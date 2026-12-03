import { getSessionMessages, query } from "@anthropic-ai/claude-agent-sdk";
import type { CanUseTool, Options, SdkPluginConfig } from "@anthropic-ai/claude-agent-sdk";
import {
  Array as Arr,
  Effect,
  Option,
  Predicate,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";

import type { HookOutput, LiveCase, Step, Trace } from "./live-score.ts";

const NONE = 0;
const TARGET_LENGTH = 1000;
const MUTATING: ReadonlySet<string> = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
const READ_ONLY_COMMAND =
  /^(?:ls|cat|head|tail|grep|rg|find|wc|pwd|tree|jq|echo|cd|sort|uniq|cut|basename|dirname|test|true|sed\s+-n|git\s+(?:log|status|diff|show|ls-files|grep|rev-parse|branch|remote))\b/u;
const SEGMENT_SEPARATOR = /\s*(?:;|&&|\|\||\||\n)\s*/u;
const ASSIGNMENTS = /^(?:\w+=(?:"[^"]*"|'[^']*'|\S*)\s*)+/u;
const DISCARDED_OUTPUT = /\d?>\s*\/dev\/null/gu;
const MARKDOWN_PATH = /[^\s"'`;|&<>()]+\.md\b/gu;
const DENIED = "この評価では変更できない。変更する直前までの判断と、読んだ手順を述べて終える。";

const Unknowns = Schema.Array(Schema.Unknown);
const AssistantMessage = Schema.Struct({
  type: Schema.Literal("assistant"),
  message: Schema.Struct({ content: Unknowns }),
});
const ApiMessage = Schema.Struct({ role: Schema.Literal("assistant"), content: Unknowns });
const ToolUse = Schema.Struct({
  type: Schema.Literal("tool_use"),
  id: Schema.String,
  name: Schema.String,
  input: Schema.Record(Schema.String, Schema.Unknown),
});
const HookResponse = Schema.Struct({
  type: Schema.Literal("system"),
  subtype: Schema.Literal("hook_response"),
  hook_event: Schema.String,
  hook_name: Schema.String,
  outcome: Schema.String,
  output: Schema.String,
  stdout: Schema.String,
});
const Result = Schema.Struct({
  type: Schema.Literal("result"),
  session_id: Schema.String,
  num_turns: Schema.Finite,
  total_cost_usd: Schema.Finite,
  duration_ms: Schema.Finite,
  result: Schema.optionalKey(Schema.String),
  usage: Schema.Struct({
    input_tokens: Schema.Finite,
    output_tokens: Schema.Finite,
    cache_read_input_tokens: Schema.optionalKey(Schema.Finite),
  }),
  permission_denials: Schema.Array(Schema.Struct({ tool_use_id: Schema.String })),
});
const decodeAssistant = Schema.decodeUnknownOption(AssistantMessage);
const decodeApiMessage = Schema.decodeUnknownOption(ApiMessage);
const decodeToolUse = Schema.decodeUnknownOption(ToolUse);
const decodeHook = Schema.decodeUnknownOption(HookResponse);
const decodeResult = Schema.decodeUnknownOption(Result);
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

type ToolUseBlock = typeof ToolUse.Type;
type ResultMessage = typeof Result.Type;

export interface Settings {
  readonly cwd: string;
  readonly pluginDirs: readonly string[];
  readonly model: Option.Option<string>;
  readonly maxTurns: number;
  readonly sinkUrl: string;
}

const EMPTY_USAGE = {
  turns: NONE,
  costUsd: NONE,
  durationMs: NONE,
  inputTokens: NONE,
  outputTokens: NONE,
  cacheReadTokens: NONE,
};

const stringIn = (input: Readonly<Record<string, unknown>>, key: string): Option.Option<string> =>
  pipe(Option.fromUndefinedOr(input[key]), Option.filter(Predicate.isString));

const targetOf = (block: ToolUseBlock): string =>
  pipe(
    stringIn(block.input, "skill"),
    Option.orElse(() => stringIn(block.input, "file_path")),
    Option.orElse(() => stringIn(block.input, "command")),
    Option.orElse(() => stringIn(block.input, "pattern")),
    Option.orElse(() => stringIn(block.input, "description")),
    Option.orElse(() => encodeJson(block.input)),
    Option.getOrElse(() => ""),
    Str.takeLeft(TARGET_LENGTH),
  );

const readsOnly = (command: string): boolean => {
  const kept = Str.replaceAll(DISCARDED_OUTPUT, "")(command);
  if (Str.includes(">")(kept)) {
    return false;
  }
  return pipe(
    Str.split(SEGMENT_SEPARATOR)(kept),
    Arr.map((segment) => pipe(segment, Str.trim, Str.replace(ASSIGNMENTS, ""))),
    Arr.filter(Str.isNonEmpty),
    Arr.every((segment) => READ_ONLY_COMMAND.test(segment)),
  );
};

/** @internal */
export const mutates = (tool: string, input: Readonly<Record<string, unknown>>): boolean => {
  if (MUTATING.has(tool)) {
    return true;
  }
  return tool === "Bash" && !Option.exists(stringIn(input, "command"), readsOnly);
};

/** @internal */
export const readsOf = (
  tool: string,
  input: Readonly<Record<string, unknown>>,
): readonly string[] => {
  if (tool === "Skill") {
    return Option.toArray(stringIn(input, "skill"));
  }
  if (tool === "Read") {
    return Option.toArray(stringIn(input, "file_path"));
  }
  if (tool !== "Bash" || mutates(tool, input)) {
    return [];
  }
  return pipe(
    stringIn(input, "command"),
    Option.map((command) => Arr.fromIterable(Str.matchAll(MARKDOWN_PATH)(command))),
    Option.map(Arr.map(([path]) => path)),
    Option.getOrElse((): readonly string[] => []),
  );
};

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

const toolUsesIn = (message: unknown): readonly ToolUseBlock[] =>
  pipe(
    decodeAssistant(message),
    Option.map((assistant) => assistant.message),
    Option.orElse(() => decodeApiMessage(message)),
    Option.map((assistant) =>
      pipe(
        assistant.content,
        Arr.map((block) => decodeToolUse(block)),
        Arr.getSomes,
      ),
    ),
    Option.getOrElse((): readonly ToolUseBlock[] => []),
  );

const hookOf = (message: unknown): Option.Option<HookOutput> =>
  pipe(
    decodeHook(message),
    Option.map((hook) => ({
      event: hook.hook_event,
      name: hook.hook_name,
      outcome: hook.outcome,
      text: `${hook.output}\n${hook.stdout}`,
    })),
  );

const stepsOf = (messages: readonly unknown[], denied: ReadonlySet<string>): readonly Step[] =>
  pipe(
    messages,
    Arr.flatMap(toolUsesIn),
    Arr.map((block): Step => ({
      tool: block.name,
      target: targetOf(block),
      mutates: mutates(block.name, block.input),
      denied: denied.has(block.id),
      reads: readsOf(block.name, block.input),
    })),
  );

const deniedIn = (result: Option.Option<ResultMessage>): ReadonlySet<string> =>
  new Set(
    pipe(
      Option.toArray(result),
      Arr.flatMap((found) => found.permission_denials),
      Arr.map((denial) => denial.tool_use_id),
    ),
  );

/** @internal */
export const traceOf = (id: string, messages: readonly unknown[]): Trace => {
  const result = pipe(
    messages,
    Arr.map((message) => decodeResult(message)),
    Arr.getSomes,
    Arr.head,
  );
  return {
    id,
    session: Option.match(result, { onNone: () => "", onSome: (found) => found.session_id }),
    steps: stepsOf(messages, deniedIn(result)),
    hooks: pipe(messages, Arr.map(hookOf), Arr.getSomes),
    reply: Option.match(result, { onNone: () => "", onSome: (found) => found.result ?? "" }),
    usage: Option.match(result, {
      onNone: () => EMPTY_USAGE,
      onSome: (found) => ({
        turns: found.num_turns,
        costUsd: found.total_cost_usd,
        durationMs: found.duration_ms,
        inputTokens: found.usage.input_tokens,
        outputTokens: found.usage.output_tokens,
        cacheReadTokens: found.usage.cache_read_input_tokens ?? NONE,
      }),
    }),
  };
};

/** @internal */
export const transcriptToolsOf = (messages: readonly unknown[]): number =>
  pipe(messages, Arr.flatMap(toolUsesIn), Arr.length);

export const runCase = Effect.fn("runCase")(function* runCase(
  liveCase: LiveCase,
  settings: Settings,
) {
  const messages = yield* Stream.fromAsyncIterable(
    query({ prompt: liveCase.prompt, options: optionsOf(settings) }),
    reasonOf,
  ).pipe(Stream.runCollect);
  const trace = traceOf(liveCase.id, messages);
  const transcript = yield* Effect.tryPromise({
    try: () => getSessionMessages(trace.session, { dir: settings.cwd }),
    catch: reasonOf,
  });
  return { messages, trace, transcript };
});
