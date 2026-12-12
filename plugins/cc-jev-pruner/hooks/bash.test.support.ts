import type { HttpResponse, SessionMessage, ToolCallResult } from "claude-code";

import { jsonParsed, jsonText } from "./backend.js";
import { resolveBashConfig } from "./bash-config.js";
import { bashOutput } from "./bash-hook.js";
import type { Trimmed } from "./bash-hook.js";
import { Engine } from "./engine.js";
import type { EngineShape } from "./engine.js";
import { REQUEST_LOG_DIR } from "./request-log.js";
import {
  Array as Arr,
  Effect,
  MutableRef,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-test-support.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-test-support.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-bash-test-support.ok */
const OK = 200;
/** @hime5 cc-jev-pruner.hooks-bash-test-support.default-score */
const DEFAULT_SCORE = 0.1;
/** @hime5 cc-jev-pruner.hooks-bash-test-support.stdout-lines */
const STDOUT_LINES = 200;
/** @hime5 cc-jev-pruner.hooks-bash-test-support.stdout-words */
const STDOUT_WORDS = 55;

/** @hime5 cc-jev-pruner.hooks-bash-test-support.messages */
export const MESSAGES: readonly SessionMessage[] = [
  { role: "user", text: "Keep artifact alpha.", toolUses: [] },
  { role: "assistant", text: "Alpha is needed for deployment.", toolUses: [] },
  { role: "user", text: "Continue.", toolUses: [] },
  { role: "user", text: "Run checks.", toolUses: [] },
  { role: "user", text: "Build now.", toolUses: [] },
];

/** @hime5 cc-jev-pruner.hooks-bash-test-support.stdout */
export const STDOUT = Arr.join(
  Arr.makeBy(
    STDOUT_LINES,
    (index) => `${Str.repeat(STDOUT_WORDS)("cache ")}compiled module ${String(index)} successfully`,
  ),
  "\n",
);

/** @hime5 cc-jev-pruner.hooks-bash-test-support.setup */
export interface Setup {
  readonly options?: Readonly<Record<string, unknown>>;
  readonly result?: Readonly<Record<string, unknown>>;
  readonly answer?: ToolCallResult;
  readonly text?: string;
  readonly messages?: () => Promise<readonly SessionMessage[]>;
  readonly score?: (id: string) => number;
  readonly respond?: (body: string) => Promise<HttpResponse>;
  readonly read?: (path: string) => Promise<string>;
  readonly write?: (path: string) => Promise<void>;
  readonly log?: (text: string) => void;
  readonly archives?: ReadonlySet<string>;
  readonly command?: string;
}

/** @hime5 cc-jev-pruner.hooks-bash-test-support.run */
export interface Run {
  readonly trimmed: Trimmed;
  readonly original: ToolCallResult;
  readonly bodies: readonly string[];
  readonly writes: readonly (readonly [string, string])[];
  readonly reads: readonly string[];
  readonly logs: readonly string[];
  readonly messageReads: number;
  readonly events: readonly string[];
}

/** @hime5 cc-jev-pruner.hooks-bash-test-support.questions */
const Questions = Schema.Struct({ questions: Schema.Record(Schema.String, Schema.Unknown) });
const decodeQuestions = Schema.decodeUnknownOption(Questions);

export const questionIds = (body: string): readonly string[] =>
  pipe(
    jsonParsed(body),
    Option.flatMap((value) => decodeQuestions(value)),
    Option.map((found) => Rec.keys(found.questions)),
    Option.getOrElse((): readonly string[] => []),
  );

const answerText = (score: (id: string) => number, body: string): string => {
  const entries = pipe(
    questionIds(body),
    Arr.map((id) => [id, { type: "noul", noul: score(id) }] as const),
  );
  return jsonText({ answers: Rec.fromEntries(entries) });
};

export const answering =
  (score: (id: string) => number) =>
  (body: string): Promise<HttpResponse> =>
    Promise.resolve({ status: OK, ok: true, headers: {}, text: answerText(score, body) });

export const bodyOf = (init: { readonly body?: unknown }): string =>
  pipe(
    Option.fromUndefinedOr(init.body),
    Option.filter((body) => Predicate.isString(body)),
    Option.getOrElse(() => ""),
  );

/** @hime5 cc-jev-pruner.hooks-bash-test-support.recorded */
interface Recorded {
  readonly bodies: MutableRef.MutableRef<readonly string[]>;
  readonly writes: MutableRef.MutableRef<readonly (readonly [string, string])[]>;
  readonly reads: MutableRef.MutableRef<readonly string[]>;
  readonly logs: MutableRef.MutableRef<readonly string[]>;
  readonly messageReads: MutableRef.MutableRef<number>;
  readonly events: MutableRef.MutableRef<readonly string[]>;
}

const appended = <Value>(ref: MutableRef.MutableRef<readonly Value[]>, value: Value): void => {
  MutableRef.update(ref, (values) => [...values, value]);
};

const recorded = (): Recorded => ({
  bodies: MutableRef.make<readonly string[]>([]),
  writes: MutableRef.make<readonly (readonly [string, string])[]>([]),
  reads: MutableRef.make<readonly string[]>([]),
  logs: MutableRef.make<readonly string[]>([]),
  messageReads: MutableRef.make(NONE),
  events: MutableRef.make<readonly string[]>([]),
});

const missing = (): Promise<never> => Promise.reject(new Error("not available in tests"));

const engineFor = (setup: Setup, record: Recorded): EngineShape => ({
  now: (): ReturnType<EngineShape["now"]> => Promise.resolve(NONE),
  env: (): ReturnType<EngineShape["env"]> =>
    Promise.resolve(Option.getOrUndefined(Option.none<string>())),
  fetch: (_url, init): ReturnType<EngineShape["fetch"]> => {
    const body = bodyOf(init);
    appended(record.bodies, body);
    appended(record.events, "fetch");
    return (setup.respond ?? answering(setup.score ?? ((): number => DEFAULT_SCORE)))(body);
  },
  sessionId: (): ReturnType<EngineShape["sessionId"]> => Promise.resolve("s"),
  sessionRoot: (): ReturnType<EngineShape["sessionRoot"]> => Promise.resolve("/p"),
  messages: (): ReturnType<EngineShape["messages"]> => {
    MutableRef.update(record.messageReads, (count) => count + ONE);
    return (
      setup.messages ?? ((): Promise<readonly SessionMessage[]> => Promise.resolve(MESSAGES))
    )();
  },
  usage: missing,
  compact: missing,
  exists: (): ReturnType<EngineShape["exists"]> => Promise.resolve(false),
  read: (path): ReturnType<EngineShape["read"]> => {
    appended(record.reads, path);
    return (setup.read ?? ((): Promise<string> => Promise.resolve("")))(path);
  },
  write: (path, text): ReturnType<EngineShape["write"]> => {
    appended(record.writes, [path, text] as const);
    appended(record.events, `write ${path}`);
    return (setup.write ?? ((): Promise<void> => Promise.resolve()))(path);
  },
  log: (text): ReturnType<EngineShape["log"]> => {
    appended(record.logs, text);
    (setup.log ?? ((): void => Option.getOrUndefined(Option.none())))(text);
  },
  toast: (): ReturnType<EngineShape["toast"]> => Option.getOrUndefined(Option.none()),
});

const originalOf = (setup: Setup): ToolCallResult =>
  setup.answer ?? {
    result: { stdout: STDOUT, stderr: "stderr stays intact", interrupted: false, ...setup.result },
    ...Rec.fromEntries(
      pipe(
        Option.fromUndefinedOr(setup.text),
        Option.match({ onNone: () => [], onSome: (text) => [["text", text] as const] }),
      ),
    ),
  };

export const hooked = (setup: Setup = {}): Effect.Effect<Run> => {
  const record = recorded();
  const options = {
    openrouter_api_key: "mock-key",
    openrouter_model: "typesafe/jev-1.13",
    ...setup.options,
  };
  const original = originalOf(setup);
  const context = {
    config: resolveBashConfig(options),
    options,
    archives: (): ReadonlySet<string> => setup.archives ?? new Set(),
  };
  const call = { command: setup.command ?? "build", toolUseId: "bash-test", answer: original };
  return pipe(
    bashOutput(call, context),
    Effect.provideService(Engine, engineFor(setup, record)),
    Effect.map((trimmed) => ({
      trimmed,
      original,
      bodies: MutableRef.get(record.bodies),
      writes: MutableRef.get(record.writes),
      reads: MutableRef.get(record.reads),
      logs: MutableRef.get(record.logs),
      messageReads: MutableRef.get(record.messageReads),
      events: MutableRef.get(record.events),
    })),
  );
};

export const archiveWrites = (run: Run): readonly (readonly [string, string])[] =>
  pipe(
    run.writes,
    Arr.filter(([path]) => !Str.startsWith(REQUEST_LOG_DIR)(path)),
  );

export const stdoutOf = (run: Run): string =>
  pipe(
    Option.fromUndefinedOr(run.trimmed.answer.result),
    Option.filter((value) => Predicate.isObject(value)),
    Option.flatMap((value) => Rec.get(Rec.fromEntries(Rec.toEntries(value)), "stdout")),
    Option.filter((value) => Predicate.isString(value)),
    Option.getOrElse(() => ""),
  );

export const runPlain = <Value>(effect: Effect.Effect<Value>): Promise<Value> =>
  Effect.runPromise(effect);

/** @hime5 cc-jev-pruner.hooks-bash-test-support.decision-prefix */
const DECISION_PREFIX = "fast-jev-output decision ";

export const decisionsOf = (run: Run): readonly Readonly<Record<string, unknown>>[] =>
  pipe(
    run.logs,
    Arr.filter((line) => Str.startsWith(DECISION_PREFIX)(line)),
    Arr.map((line) => jsonParsed(Str.slice(Str.length(DECISION_PREFIX))(line))),
    Arr.getSomes,
    Arr.filter((value) => Predicate.isObject(value)),
    Arr.map((value) => Rec.fromEntries(Rec.toEntries(value))),
  );

export const lastDecision = (run: Run): Readonly<Record<string, unknown>> =>
  Option.getOrElse(Arr.last(decisionsOf(run)), () => ({}));

export const persisted = (path: string, stdout: string): Readonly<Record<string, unknown>> => ({
  persistedOutputPath: path,
  stdout,
});

export const resultOf = (run: Run): Readonly<Record<string, unknown>> =>
  pipe(
    Option.fromUndefinedOr(run.trimmed.answer.result),
    Option.filter((value) => Predicate.isObject(value)),
    Option.map((value) => Rec.fromEntries(Rec.toEntries(value))),
    Option.getOrElse(() => ({})),
  );
