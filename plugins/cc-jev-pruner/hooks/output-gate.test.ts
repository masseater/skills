import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import { archiveWrites, hooked, runPlain } from "./bash.test.support.ts";
import type { Engine } from "./engine.ts";
import type { Ask } from "./jev.ts";
import type { TrimFailure } from "./output-trim.ts";
import type { TrimOptions, TrimResult } from "./output-types.ts";
import {
  answersFor,
  contains,
  counted,
  joined,
  lineAt,
  NONE,
  ONE,
  runTest,
  scoringAll,
  trim,
} from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Ref,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-gate-test.floor */
const FLOOR = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.below-floor */
const BELOW_FLOOR = 9999;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.raised-floor */
const RAISED_FLOOR = 20_000;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.stderr-tokens */
const STDERR_TOKENS = 20_000;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.log-lines */
const LOG_LINES = 30;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.log-words */
const LOG_WORDS = 360;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.chunk-chars */
const CHUNK_CHARS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.release-lines */
const RELEASE_LINES = 200;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.context-from */
const CONTEXT_FROM = 60;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.context-to */
const CONTEXT_TO = 79;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.release-at */
const RELEASE_AT = 65;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.context-words */
const CONTEXT_WORDS = 200;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.progress-words */
const PROGRESS_WORDS = 4;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.small-state */
const SMALL_STATE = 1000;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.medium-state */
const MEDIUM_STATE = 3000;
/** @hime5 cc-jev-pruner.hooks-output-gate-test.fourth */
const FOURTH = 3;

const withTokens = (tokens: number): string =>
  Arr.join(
    Arr.makeBy(tokens, () => "cache"),
    "\n",
  );

/** @hime5 cc-jev-pruner.hooks-output-gate-test.asked */
interface Asked {
  readonly calls: number;
  readonly result: TrimResult;
  readonly output: string;
}

const asksFor = (
  tokens: number,
  options: Partial<TrimOptions> = {},
): Effect.Effect<Asked, TrimFailure, Engine> =>
  Effect.gen(function* asked() {
    const jev = yield* counted(scoringAll(NONE));
    const output = withTokens(tokens);
    const result = yield* trim({ command: "build", goal: "", output }, jev.ask, options);
    const calls = yield* jev.calls;
    return { calls, result, output };
  });

test("output at or below 10,000 tokens is left alone without scoring", () =>
  runTest(
    Effect.gen(function* belowFloor() {
      const below = yield* asksFor(BELOW_FLOOR);
      const at = yield* asksFor(FLOOR);

      expect([
        estimateTokens(at.output),
        below.calls,
        at.calls,
        at.result.output === at.output,
        at.result.trimmed,
      ]).toEqual([FLOOR, NONE, NONE, true, false]);
    }),
  ));

test("output above 10,000 tokens is scored", () =>
  runTest(
    Effect.gen(function* aboveFloor() {
      const above = yield* asksFor(FLOOR + ONE);

      expect([above.calls > NONE, above.result.trimmed]).toEqual([true, true]);
    }),
  ));

test("the token floor can be raised but not lowered", () =>
  runTest(
    Effect.gen(function* raised() {
      const lowered = yield* asksFor(FLOOR, { minTokens: NONE });
      const higher = yield* asksFor(FLOOR + ONE, { minTokens: RAISED_FLOOR });

      expect([lowered.calls, higher.calls]).toEqual([NONE, NONE]);
    }),
  ));

test("small stdout skips history, archives and requests even with large stderr", () =>
  runPlain(
    Effect.gen(function* smallStdout() {
      const run = yield* hooked({
        result: { stdout: withTokens(FLOOR), stderr: withTokens(STDERR_TOKENS) },
      });

      expect([
        run.trimmed.answer === run.original,
        run.messageReads,
        run.bodies.length,
        archiveWrites(run).length,
      ]).toEqual([true, NONE, NONE, NONE]);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-gate-test.log */
const LOG = Arr.join(
  Arr.makeBy(LOG_LINES, () => Str.repeat(LOG_WORDS)("log ")),
  "\n",
);

const decisionOf = (
  output: string,
  command: string,
  options: Partial<TrimOptions>,
): Effect.Effect<string, TrimFailure, Engine> =>
  Effect.map(
    trim({ command, goal: "check", output }, scoringAll(ONE), options),
    (result) => result.decision,
  );

test("each skipped or kept trim reports its decision", () =>
  runTest(
    Effect.gen(function* decisions() {
      const found = yield* Effect.all(
        [
          decisionOf("short", "make", {}),
          decisionOf(`${LOG}\0`, "make", {}),
          decisionOf(LOG, "cat source.txt", {}),
          decisionOf(LOG, "make", {}),
          decisionOf(LOG, "make", { chunkChars: CHUNK_CHARS }),
          decisionOf(LOG, "make", { chunkChars: CHUNK_CHARS, maxChars: ONE }),
        ],
        { concurrency: 1 },
      );

      expect(found).toEqual([
        "below_threshold",
        "binary",
        "document",
        "few_chunks",
        "kept_all",
        "budget_unfit",
      ]);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-gate-test.required */
const REQUIRED = "release identifier = build-7f84";

const releaseLine = (index: number): string => {
  if (index === RELEASE_AT) {
    return `${Str.repeat(CONTEXT_WORDS)("context ")}${REQUIRED}`;
  }
  if (Num.between(index, { minimum: CONTEXT_FROM, maximum: CONTEXT_TO })) {
    return Str.repeat(CONTEXT_WORDS)("context ");
  }
  return Str.repeat(PROGRESS_WORDS)("progress: unchanged ");
};

/** @hime5 cc-jev-pruner.hooks-output-gate-test.release */
const RELEASE = Arr.makeBy(RELEASE_LINES, (index) => releaseLine(index));

const recording =
  (states: Ref.Ref<readonly string[]>): Ask =>
  (state, questions) =>
    states.pipe(
      Ref.update((seen) => [...seen, jsonText(state)]),
      Effect.as(answersFor(questions, () => NONE)),
    );

const unseenKept = (
  maxStateTokens: number,
): Effect.Effect<readonly unknown[], TrimFailure, Engine> =>
  Effect.gen(function* unseen() {
    const states = yield* Ref.make<readonly string[]>([]);
    const result = yield* trim(
      { command: "build", goal: "Keep the release identifier.", output: joined(RELEASE) },
      recording(states),
      { maxStateTokens },
    );
    const sent = yield* Ref.get(states);
    return [
      sent.length > NONE,
      pipe(
        sent,
        Arr.every((state) => !contains(state, REQUIRED)),
      ),
      pipe(
        sent,
        Arr.some((state) => contains(state, '"id":"c4"')),
      ),
      contains(result.output, lineAt(RELEASE, RELEASE_AT)),
      Option.getOrElse(Arr.get(result.scores, FOURTH), () => ONE),
      result.trimmed,
    ];
  });

test("values a state budget cannot show are kept", () =>
  runTest(
    Effect.gen(function* partial() {
      const medium = yield* unseenKept(MEDIUM_STATE);
      const small = yield* unseenKept(SMALL_STATE);
      const expected = [true, true, false, true, NONE, true];

      expect([medium, small]).toEqual([expected, expected]);
    }),
  ));
