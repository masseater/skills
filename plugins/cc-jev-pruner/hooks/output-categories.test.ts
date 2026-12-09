import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import type { ConversationMessage } from "./bash-history.ts";
import { choose } from "./choose.ts";
import type { Engine } from "./engine.ts";
import type { Ask, Questions } from "./jev.ts";
import type { TrimFailure } from "./output-trim.ts";
import type { TrimOptions, TrimResult } from "./output-types.ts";
import {
  answersFor,
  contains,
  joined,
  lineAt,
  linesOf,
  NONE,
  ONE,
  repeated,
  runTest,
  splitLines,
  stateTokensOf,
  trim,
} from "./output.test.support.ts";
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

/** @hime5 cc-jev-pruner.hooks-output-categories-test.lines */
const LINES = 200;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.words */
const WORDS = 30;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.keep-chunks */
const KEEP_CHUNKS = 0.9;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.drop-groups */
const DROP_GROUPS = 0.1;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.state-tokens */
const STATE_TOKENS = 25_000;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.small-budget */
const SMALL_BUDGET = 8000;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.large-budget */
const LARGE_BUDGET = 20_000;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.small-state */
const SMALL_STATE = 4000;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.request-tokens */
const REQUEST_TOKENS = 30_000;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.few-lines */
const FEW_LINES = 10;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.many-requests */
const MANY_REQUESTS = 200;
/** @hime5 cc-jev-pruner.hooks-output-categories-test.prior-words */
const PRIOR_WORDS = 2000;

/** @hime5 cc-jev-pruner.hooks-output-categories-test.noise */
const NOISE = joined(
  linesOf(LINES, (index) => `${String(index)}: ${repeated("cached unchanged ", WORDS)}`),
);
/** @hime5 cc-jev-pruner.hooks-output-categories-test.noise-lines */
const NOISE_LINES = splitLines(NOISE);

/** @hime5 cc-jev-pruner.hooks-output-categories-test.call */
interface Call {
  readonly state: object;
  readonly questions: Questions;
}

const recording =
  (calls: Ref.Ref<readonly Call[]>, score: (id: string) => number): Ask =>
  (state, questions) =>
    calls.pipe(
      Ref.update((seen) => [...seen, { state, questions }]),
      Effect.as(answersFor(questions, score)),
    );

/** @hime5 cc-jev-pruner.hooks-output-categories-test.categorized */
const Categorized = Schema.Struct({
  category: Schema.String,
  categoryGuidance: Schema.String,
  history: Schema.Unknown,
});
const decodeCategorized = Schema.decodeUnknownOption(Categorized);

const categoryOf = (state: object): string =>
  pipe(
    decodeCategorized(state),
    Option.map((found) => found.category),
    Option.getOrElse(() => ""),
  );

const guidanceOf = (state: object): string =>
  pipe(
    decodeCategorized(state),
    Option.map((found) => found.categoryGuidance),
    Option.getOrElse(() => ""),
  );

const historyOf = (state: object): string =>
  pipe(
    decodeCategorized(state),
    Option.map((found) => jsonText(found.history)),
    Option.getOrElse(() => ""),
  );

/** @hime5 cc-jev-pruner.hooks-output-categories-test.recorded */
interface Recorded {
  readonly calls: readonly Call[];
  readonly result: TrimResult;
}

const recorded = (
  input: {
    readonly command: string;
    readonly goal: string;
    readonly output: string;
    readonly messages?: readonly ConversationMessage[];
  },
  score: (id: string) => number,
  options: Partial<TrimOptions>,
): Effect.Effect<Recorded, TrimFailure, Engine> =>
  Effect.gen(function* record() {
    const calls = yield* Ref.make<readonly Call[]>([]);
    const result = yield* trim(input, recording(calls, score), options);
    return { calls: yield* Ref.get(calls), result };
  });

const isGroup = (questions: Questions): boolean =>
  pipe(
    Rec.keys(questions),
    Arr.some((id) => Str.startsWith("g")(id)),
  );

/** @hime5 cc-jev-pruner.hooks-output-categories-test.budgeted */
const BUDGETED = [
  ["npm run build", "build", SMALL_BUDGET],
  ["rg auth src", "search", SMALL_BUDGET],
  ["npm run build", "build", LARGE_BUDGET],
  ["rg auth src", "search", LARGE_BUDGET],
] as const;

const budgeted = (
  command: string,
  category: string,
  maxChars: number,
): Effect.Effect<readonly boolean[], TrimFailure, Engine> =>
  Effect.map(
    recorded(
      { command, goal: "Keep relevant evidence.", output: NOISE },
      (id) => choose(Str.startsWith("c")(id), KEEP_CHUNKS, DROP_GROUPS),
      { maxChars },
    ),
    ({ calls, result }) => [
      pipe(
        calls,
        Arr.some((call) => isGroup(call.questions)),
      ),
      pipe(
        calls,
        Arr.every(
          (call) =>
            categoryOf(call.state) === category &&
            Str.isNonEmpty(guidanceOf(call.state)) &&
            stateTokensOf(call.state) <= STATE_TOKENS,
        ),
      ),
      result.trimmed,
      Str.length(result.output) <= maxChars,
      result.decision === "pruned",
    ],
  );

test("build and search guidance holds at every budget", () =>
  runTest(
    Effect.gen(function* budgets() {
      const results = yield* Effect.all(
        pipe(
          BUDGETED,
          Arr.map(([command, category, maxChars]) => budgeted(command, category, maxChars)),
        ),
        { concurrency: 1 },
      );

      expect(results).toEqual(
        pipe(
          BUDGETED,
          Arr.map(() => [true, true, true, true, true]),
        ),
      );
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-categories-test.guided */
const GUIDED = [
  ["npm run build", "build", "artifact paths"],
  ["rg auth src", "search", "repetition alone does not make a match disposable"],
] as const;

const PRIOR: readonly ConversationMessage[] = [
  {
    role: "user",
    text: "",
    toolUses: [],
    toolResults: [{ tool_use_id: "prior", text: repeated("prior evidence ", PRIOR_WORDS) }],
  },
];

/** @hime5 cc-jev-pruner.hooks-output-categories-test.diagnosed */
const DIAGNOSED = Str.replace("100:", "ERROR: required diagnostic")(NOISE);

const guided = (
  command: string,
  category: string,
  guidance: string,
): Effect.Effect<readonly unknown[], TrimFailure, Engine> =>
  Effect.map(
    recorded(
      { command, goal: "Investigate the problem.", output: DIAGNOSED, messages: PRIOR },
      () => NONE,
      { maxStateTokens: SMALL_STATE, chunkLines: FEW_LINES, maxScoringRequests: MANY_REQUESTS },
    ),
    ({ calls, result }) => [
      calls.length > ONE && calls.length <= MANY_REQUESTS + ONE,
      pipe(
        calls,
        Arr.every(
          (call) =>
            categoryOf(call.state) === category &&
            contains(guidanceOf(call.state), guidance) &&
            stateTokensOf(call.state) <= SMALL_STATE &&
            stateTokensOf({ state: call.state, questions: call.questions }) <= REQUEST_TOKENS,
        ),
      ),
      new Set(
        pipe(
          calls,
          Arr.map((call) => historyOf(call.state)),
        ),
      ).size,
      result.trimmed,
      contains(result.output, "ERROR: required diagnostic"),
      contains(result.output, lineAt(NOISE_LINES, NONE)),
      contains(result.output, lineAt(NOISE_LINES, LINES - ONE)),
    ],
  );

test("every bounded request carries its category guidance", () =>
  runTest(
    Effect.gen(function* guidance() {
      const results = yield* Effect.all(
        pipe(
          GUIDED,
          Arr.map(([command, category, text]) => guided(command, category, text)),
        ),
        { concurrency: 1 },
      );

      expect(results).toEqual(
        pipe(
          GUIDED,
          Arr.map(() => [true, true, ONE, true, true, true, true]),
        ),
      );
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-categories-test.context */
const Context = Schema.Struct({ context: Schema.String });
const decodeContext = Schema.decodeUnknownOption(Context);

const firstCall = (command: string): Effect.Effect<Option.Option<Call>, TrimFailure, Engine> =>
  Effect.map(
    recorded({ command, goal: "g", output: NOISE }, () => NONE, {}),
    ({ calls }) => Arr.head(calls),
  );

const stateText = (call: Option.Option<Call>): string =>
  pipe(
    call,
    Option.map((found) => jsonText(found.state)),
    Option.getOrElse(() => ""),
  );

const questionsText = (call: Option.Option<Call>): string =>
  pipe(
    call,
    Option.map((found) => jsonText(found.questions)),
    Option.getOrElse(() => ""),
  );

const contextText = (call: Option.Option<Call>): string =>
  pipe(
    call,
    Option.flatMap((found) => decodeContext(found.state)),
    Option.map((found) => found.context),
    Option.getOrElse(() => ""),
  );

test("an unknown command leaves the state and questions unchanged", () =>
  runTest(
    Effect.gen(function* unknown() {
      const general = yield* firstCall("custom-command");
      const build = yield* firstCall("npm test");

      expect([
        contains(stateText(general), '"category"'),
        contains(stateText(general), '"categoryGuidance"'),
        questionsText(build) === questionsText(general),
        contextText(build) === contextText(general),
      ]).toEqual([false, false, true, true]);
    }),
  ));
