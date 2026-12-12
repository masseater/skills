import { jsonText } from "./backend.js";
import { Engine } from "./engine.js";
import type { EngineShape } from "./engine.js";
import { JevFailed } from "./jev.js";
import type { Answers, Ask, Questions } from "./jev.js";
import { trimOutput } from "./output-trim.js";
import type { TrimFailure } from "./output-trim.js";
import { DEFAULT_TRIM_OPTIONS } from "./output-types.js";
import type { TrimInput, TrimOptions, TrimResult } from "./output-types.js";
import { estimateStateTokens } from "./tokens.js";
import {
  Array as Arr,
  Effect,
  Option,
  Record as Rec,
  Ref,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-test-support.none */
export const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-test-support.one */
export const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-output-test-support.keep */
export const KEEP = 0.9;
/** @hime5 cc-jev-pruner.hooks-output-test-support.drop */
export const DROP = 0.1;
/** @hime5 cc-jev-pruner.hooks-output-test-support.barely */
export const BARELY = 0.01;
/** @hime5 cc-jev-pruner.hooks-output-test-support.overflow */
export const OVERFLOW = 'Jev request failed (400): {"detail":{"error_type":"max_tokens_exceeded"}}';

const missing = (): Promise<never> => Promise.reject(new Error("not available in tests"));

const QUIET_ENGINE: EngineShape = {
  now: () => Promise.resolve(NONE),
  env: () => Promise.resolve(Option.getOrUndefined(Option.none<string>())),
  fetch: missing,
  sessionId: () => Promise.resolve("session"),
  sessionRoot: () => Promise.resolve("/work/project"),
  messages: () => Promise.resolve([]),
  usage: missing,
  compact: missing,
  exists: () => Promise.resolve(false),
  read: missing,
  write: () => Promise.resolve(),
  log: () => Option.getOrUndefined(Option.none()),
  toast: () => Option.getOrUndefined(Option.none()),
};

export const runTest = <Value, Failure>(
  effect: Effect.Effect<Value, Failure, Engine>,
): Promise<Value> => effect.pipe(Effect.provideService(Engine, QUIET_ENGINE), Effect.runPromise);

export const withEngine =
  (overrides: Partial<EngineShape>) =>
  <Value, Failure>(effect: Effect.Effect<Value, Failure, Engine>): Effect.Effect<Value, Failure> =>
    Effect.provideService(effect, Engine, { ...QUIET_ENGINE, ...overrides });

export const answersFor = (questions: Questions, score: (id: string) => number): Answers =>
  Rec.fromEntries(
    pipe(
      Rec.keys(questions),
      Arr.map((id) => [id, { noul: score(id) }] as const),
    ),
  );

/** @hime5 cc-jev-pruner.hooks-output-test-support.counted */
export interface Counted {
  readonly ask: Ask;
  readonly calls: Effect.Effect<number>;
}

export const counted = (ask: Ask): Effect.Effect<Counted> =>
  Effect.map(Ref.make(NONE), (calls) => ({
    ask: (state, questions) =>
      calls.pipe(
        Ref.update((count) => count + ONE),
        Effect.andThen(ask(state, questions)),
      ),
    calls: Ref.get(calls),
  }));

export const scoring =
  (score: (id: string) => number): Ask =>
  (_state, questions) =>
    Effect.succeed(answersFor(questions, score));

export const scoringAll = (score: number): Ask => scoring(() => score);

export const failingWith =
  (reason: string): Ask =>
  () =>
    Effect.fail(JevFailed.make({ reason }));

export const stateTokensOf = (state: object): number => estimateStateTokens(jsonText(state));

/** @hime5 cc-jev-pruner.hooks-output-test-support.trimming */
export interface Trimming {
  readonly command: string;
  readonly goal: string;
  readonly output: string;
  readonly fullOutputPath?: string;
  readonly messages?: TrimInput["messages"];
}

export const inputOf = (trimming: Trimming): TrimInput => ({
  command: trimming.command,
  goal: trimming.goal,
  output: trimming.output,
  fullOutputPath: Option.fromUndefinedOr(trimming.fullOutputPath),
  messages: trimming.messages ?? [],
});

const optionsOf = (options: Partial<TrimOptions>): TrimOptions => ({
  ...DEFAULT_TRIM_OPTIONS,
  ...options,
});

export const trim = (
  trimming: Trimming,
  ask: Ask,
  options: Partial<TrimOptions> = {},
): Effect.Effect<TrimResult, TrimFailure, Engine> =>
  trimOutput(inputOf(trimming), ask, optionsOf(options));

export const failureOf = (
  trimming: Trimming,
  ask: Ask,
  options: Partial<TrimOptions> = {},
): Effect.Effect<string, never, Engine> =>
  Effect.match(trim(trimming, ask, options), {
    onFailure: (failure) => failure.reason,
    onSuccess: () => "",
  });

export const linesOf = (count: number, line: (index: number) => string): readonly string[] =>
  Arr.makeBy(count, (index) => line(index));

export const joined = (lines: readonly string[]): string => Arr.join(lines, "\n");

export const splitLines = (text: string): readonly string[] => Str.split("\n")(text);

export const repeated = (text: string, times: number): string => Str.repeat(times)(text);

export const contains = (text: string, part: string): boolean => Str.includes(part)(text);

export const lineAt = (lines: readonly string[], index: number): string =>
  Option.getOrElse(Arr.get(lines, index), () => "");

/** @hime5 cc-jev-pruner.hooks-output-test-support.with-chunks */
const WithChunks = Schema.Struct({
  chunks: Schema.Array(Schema.Struct({ id: Schema.String, text: Schema.String })),
  history: Schema.optional(Schema.Unknown),
});
const decodeChunks = Schema.decodeUnknownOption(WithChunks);

export const chunkTextsOf = (state: object): ReadonlyMap<string, string> =>
  new Map(
    pipe(
      decodeChunks(state),
      Option.map((found) => found.chunks),
      Option.getOrElse(() => []),
      Arr.map((chunk) => [chunk.id, chunk.text] as const),
    ),
  );

export const chunkHas = (state: object, id: string, part: string): boolean =>
  contains(chunkTextsOf(state).get(id) ?? "", part);

export const historyOf = (state: object): string =>
  pipe(
    decodeChunks(state),
    Option.map((found) => jsonText(found.history)),
    Option.getOrElse(() => ""),
  );

export const isRefinement = (questions: Questions): boolean =>
  pipe(
    Rec.keys(questions),
    Arr.some((id) => Str.startsWith("g")(id)),
  );
