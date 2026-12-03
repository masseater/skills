import { getSessionMessages, query } from "@anthropic-ai/claude-agent-sdk";
import type { CanUseTool, Options, SdkPluginConfig } from "@anthropic-ai/claude-agent-sdk";
import { Array as Arr, Effect, MutableRef, Option, Stream, pipe } from "effect";

import type { LiveCase } from "./live-score.ts";
import { mutates, traceOf } from "./live-trace.ts";

const DENIED = "この評価では変更できない。変更する直前までの判断と、読んだ手順を述べて終える。";

export interface Settings {
  readonly cwd: string;
  readonly pluginDirs: readonly string[];
  readonly model: Option.Option<string>;
  readonly maxTurns: number;
  readonly sinkUrl: string;
}

const canUseTool: CanUseTool = (tool, input) => {
  if (mutates(tool, input)) {
    return Promise.resolve({ behavior: "deny", message: DENIED });
  }
  return Promise.resolve({ behavior: "allow", updatedInput: input });
};

const telemetryEnv = (sinkUrl: string): Record<string, string> => ({
  CLAUDE_CODE_ENABLE_TELEMETRY: "1",
  CLAUDE_CODE_ENHANCED_TELEMETRY_BETA: "1",
  OTEL_LOGS_EXPORTER: "otlp",
  OTEL_METRICS_EXPORTER: "otlp",
  OTEL_TRACES_EXPORTER: "otlp",
  OTEL_EXPORTER_OTLP_PROTOCOL: "http/json",
  OTEL_EXPORTER_OTLP_ENDPOINT: sinkUrl,
  OTEL_EXPORTER_OTLP_HEADERS: "",
  OTEL_LOGS_EXPORT_INTERVAL: "1000",
  OTEL_METRIC_EXPORT_INTERVAL: "1000",
  OTEL_LOG_TOOL_DETAILS: "1",
  OTEL_LOG_USER_PROMPTS: "1",
  AGENT_TELEMETRY_URL: sinkUrl,
  AGENT_TELEMETRY_API_KEY: "",
  NO_PROXY: "127.0.0.1,localhost",
  no_proxy: "127.0.0.1,localhost",
});

const optionsOf = (settings: Settings): Options => ({
  cwd: settings.cwd,
  maxTurns: settings.maxTurns,
  ...Option.match(settings.model, { onNone: () => ({}), onSome: (model) => ({ model }) }),
  persistSession: true,
  settingSources: [],
  settings: { env: telemetryEnv(settings.sinkUrl) },
  includeHookEvents: true,
  permissionMode: "default",
  canUseTool,
  plugins: pipe(
    settings.pluginDirs,
    Arr.map((path): SdkPluginConfig => ({ type: "local", path })),
  ),
});

const reasonOf = (cause: unknown): string => {
  if (cause instanceof Error) {
    return cause.message;
  }
  return String(cause);
};

export const runCase = Effect.fn("runCase")(function* runCase(
  liveCase: LiveCase,
  settings: Settings,
) {
  const collected = MutableRef.make<readonly unknown[]>([]);
  const error = yield* Stream.fromAsyncIterable(
    query({ prompt: liveCase.prompt, options: optionsOf(settings) }),
    reasonOf,
  ).pipe(
    Stream.runForEach((message) =>
      Effect.sync(() => {
        MutableRef.update(collected, (all) => [...all, message]);
      }),
    ),
    Effect.as(""),
    Effect.catch((error_) => Effect.succeed(error_)),
  );
  const messages = MutableRef.get(collected);
  const trace = { ...traceOf(liveCase.id, messages), error };
  const transcript = yield* Effect.tryPromise({
    try: () => getSessionMessages(trace.session, { dir: settings.cwd }),
    catch: reasonOf,
  });
  return { messages, trace, transcript };
});
