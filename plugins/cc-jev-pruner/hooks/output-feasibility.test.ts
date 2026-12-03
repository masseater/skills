import { expect, test } from "claude-code/testing";

import { choose } from "./choose.ts";
import type { Ask } from "./jev.ts";
import {
  contains,
  counted,
  joined,
  lineAt,
  linesOf,
  NONE,
  ONE,
  repeated,
  runTest,
  scoring,
  scoringAll,
  trim,
} from "./output.test.support.ts";
import type { Trimming } from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Record as Rec, String as Str, pipe } from "./vendor/effect.js";

const MIN_TOKENS = 10_000;
const LINES = 600;
const CACHED_WORDS = 16;
const EVERY = 8;
const PREVIEW = 2000;
const NARROW_PREVIEW = 1600;
const TINY_PREVIEW = 1000;
const SMALL_PREVIEW = 1500;
const CONTEXT_WORDS = 75;
const LEFT_AT = 18;
const ERROR_AT = 19;
const RIGHT_AT = 20;
const NESTING = 200;
const UNSURE = 0.11;
const NOISE = 0.01;
const FEW_REQUESTS = 5;
const MOST_CALLS = 6;
const FAILURE_AT = 300;
const EXIT_AT = 599;
const COMPACT = { compactMarkers: true };

const progress = linesOf(
  LINES,
  (index) => `progress: item ${String(index)} ${repeated("cached ", CACHED_WORDS)}`,
);

const inputOf = (lines: readonly string[]): Trimming => ({
  command: "build",
  goal: "Keep diagnostics and final results.",
  output: joined(lines),
  fullOutputPath: "/logs/full.txt",
});

const replacedAt = (
  lines: readonly string[],
  replacements: readonly (readonly [number, string])[],
): readonly string[] => {
  const byIndex = new Map(replacements);
  return pipe(
    lines,
    Arr.map((line, index) => byIndex.get(index) ?? line),
  );
};

test("scoring is skipped when required diagnostics alone exceed the preview", () =>
  runTest(
    Effect.gen(function* diagnostics() {
      const lines = pipe(
        progress,
        Arr.map((line, index) => choose(index % EVERY === NONE, `ERROR: ${line}`, line)),
      );
      const input = inputOf(lines);
      const jev = yield* counted(scoringAll(NONE));
      const result = yield* trim(input, jev.ask, { maxChars: PREVIEW, ...COMPACT });
      const calls = yield* jev.calls;

      expect([
        estimateTokens(input.output) > MIN_TOKENS,
        result.output === input.output,
        calls,
        result.decision,
      ]).toEqual([true, true, NONE, "budget_unfit"]);
    }),
  ));

test("context across chunk edges counts toward the required floor", () =>
  runTest(
    Effect.gen(function* edges() {
      const input = inputOf(
        replacedAt(progress, [
          [LEFT_AT, repeated("left context ", CONTEXT_WORDS)],
          [ERROR_AT, "ERROR: failed request"],
          [RIGHT_AT, repeated("right context ", CONTEXT_WORDS)],
        ]),
      );
      const jev = yield* counted(scoringAll(NONE));
      const result = yield* trim(input, jev.ask, { maxChars: PREVIEW, ...COMPACT });
      const calls = yield* jev.calls;

      expect([result.output === input.output, calls]).toEqual([true, NONE]);
    }),
  ));

test("fixed compact metadata counts toward the floor before scoring", () =>
  runTest(
    Effect.gen(function* metadata() {
      const input = {
        ...inputOf(progress),
        fullOutputPath: `/logs/${repeated("nested/", NESTING)}full.txt`,
      };
      const jev = yield* counted(scoringAll(NONE));
      const result = yield* trim(input, jev.ask, { maxChars: NARROW_PREVIEW, ...COMPACT });
      const calls = yield* jev.calls;

      expect([result.output === input.output, calls]).toEqual([true, NONE]);
    }),
  ));

const isRefinement = (questions: object): boolean =>
  pipe(
    Rec.keys({ ...questions }),
    Arr.some((id) => Str.startsWith("g")(id)),
  );

test("refining stops once a chunk must keep more than fits", () =>
  runTest(
    Effect.gen(function* stops() {
      const refinements = yield* counted(scoringAll(UNSURE));
      const ask: Ask = (state, questions) =>
        choose(isRefinement(questions), refinements.ask, scoringAll(UNSURE))(state, questions);
      const input = inputOf(progress);
      const result = yield* trim(input, ask, { maxChars: TINY_PREVIEW, ...COMPACT });
      const calls = yield* refinements.calls;

      expect([result.output === input.output, calls]).toEqual([true, ONE]);
    }),
  ));

test("a small request allowance still prunes and keeps facts and context", () =>
  runTest(
    Effect.gen(function* allowance() {
      const lines = replacedAt(progress, [
        [FAILURE_AT, "ERROR: deployment blocked"],
        [EXIT_AT, "Exit status: 1"],
      ]);
      const jev = yield* counted(scoring(() => NOISE));
      const result = yield* trim(inputOf(lines), jev.ask, {
        maxChars: SMALL_PREVIEW,
        maxScoringRequests: FEW_REQUESTS,
        ...COMPACT,
      });
      const calls = yield* jev.calls;
      const kept = [NONE, FAILURE_AT - ONE, FAILURE_AT, FAILURE_AT + ONE, EXIT_AT - ONE, EXIT_AT];

      expect([
        result.trimmed,
        Str.length(result.output) <= SMALL_PREVIEW,
        calls <= MOST_CALLS,
        pipe(
          kept,
          Arr.every((index) => contains(result.output, lineAt(lines, index))),
        ),
      ]).toEqual([true, true, true, true]);
    }),
  ));
