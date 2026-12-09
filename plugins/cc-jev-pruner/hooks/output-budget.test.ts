import { expect, test } from "claude-code/testing";

import { choose } from "./choose.ts";
import type { Engine } from "./engine.ts";
import type { Ask } from "./jev.ts";
import type { TrimFailure } from "./output-trim.ts";
import {
  BARELY,
  contains,
  counted,
  failingWith,
  joined,
  KEEP,
  linesOf,
  NONE,
  ONE,
  runTest,
  scoring,
  scoringAll,
  trim,
} from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Record as Rec, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-budget-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.needle */
const NEEDLE = "ERROR worker-4 KeyError discount order=ORD-77341";
/** @hime5 cc-jev-pruner.hooks-output-budget-test.short-log */
const SHORT_LOG = 3000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.short-needle-at */
const SHORT_NEEDLE_AT = 1700;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.long-log */
const LONG_LOG = 40_000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.long-needle-at */
const LONG_NEEDLE_AT = 22_800;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.needle-share */
const NEEDLE_SHARE = 0.57;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.budget */
const BUDGET = 4000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.small-budget */
const SMALL_BUDGET = 2000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.large-budget */
const LARGE_BUDGET = 8000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.tiny-log */
const TINY_LOG = 2000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.huge-log */
const HUGE_LOG = 12_000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.log-sizes */
const LOG_SIZES = [TINY_LOG, SHORT_LOG, HUGE_LOG] as const;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.tail */
const TAIL = { command: "tail -n +1 big.log", goal: "g" };

const withNeedle = (count: number, at: number): string =>
  joined(
    linesOf(count, (index) => choose(index === at, NEEDLE, `INFO request ${String(index)} ok`)),
  );

/** @hime5 cc-jev-pruner.hooks-output-budget-test.short */
const SHORT = withNeedle(SHORT_LOG, SHORT_NEEDLE_AT);
/** @hime5 cc-jev-pruner.hooks-output-budget-test.long */
const LONG = withNeedle(LONG_LOG, LONG_NEEDLE_AT);

test("output stays whole when Jev keeps more than the budget holds", () =>
  runTest(
    Effect.gen(function* overBudget() {
      const result = yield* trim({ ...TAIL, output: SHORT }, scoringAll(KEEP), {
        maxChars: BUDGET,
      });

      expect([result.output === SHORT, result.trimmed, result.decision]).toEqual([
        true,
        false,
        "budget_unfit",
      ]);
    }),
  ));

const errorKeptIn = (lines: number): Effect.Effect<readonly boolean[], TrimFailure, Engine> => {
  const output = withNeedle(lines, Math.floor(lines * NEEDLE_SHARE));
  return Effect.map(
    trim({ ...TAIL, output }, scoringAll(BARELY), { maxChars: SMALL_BUDGET }),
    (result) => [estimateTokens(output) > MIN_TOKENS, contains(result.output, "ORD-77341")],
  );
};

test("an error line is never dropped to meet the budget", () =>
  runTest(
    Effect.gen(function* errorKept() {
      const checks = pipe(
        LOG_SIZES,
        Arr.map((lines) => errorKeptIn(lines)),
      );
      const kept = yield* Effect.all(checks, { concurrency: 1 });

      expect(kept).toEqual(
        pipe(
          LOG_SIZES,
          Arr.map(() => [true, true]),
        ),
      );
    }),
  ));

test("an oversized chunk shrinks instead of being dropped and says how many lines went", () =>
  runTest(
    Effect.gen(function* shrunk() {
      const jev = yield* counted(scoringAll(BARELY));
      const result = yield* trim({ ...TAIL, output: LONG }, jev.ask, { maxChars: LARGE_BUDGET });
      const calls = yield* jev.calls;

      expect([
        contains(result.output, "ORD-77341"),
        /trimmed \d+ more lines from this section/u.test(result.output),
        result.charsAfter <= LARGE_BUDGET,
        calls > ONE,
      ]).toEqual([true, true, true, true]);
    }),
  ));

test("output is left alone when no budget is set", () =>
  runTest(
    Effect.gen(function* noBudget() {
      const result = yield* trim({ command: "x", goal: "g", output: SHORT }, scoringAll(KEEP));

      expect([estimateTokens(SHORT) > MIN_TOKENS, result.trimmed]).toEqual([true, false]);
    }),
  ));

test("an error line stays even when Jev drops its group", () =>
  runTest(
    Effect.gen(function* groupDropped() {
      const result = yield* trim({ ...TAIL, output: LONG }, scoringAll(NONE), { maxChars: BUDGET });

      expect(contains(result.output, "ORD-77341")).toBe(true);
    }),
  ));

const refinementsFail =
  (scored: Ask, failed: Ask): Ask =>
  (state, questions) => {
    if (Arr.some(Rec.keys(questions), (id) => Str.startsWith("g")(id))) {
      return failed(state, questions);
    }
    return scored(state, questions);
  };

test("output stays whole when failed refinement prevents a safe fit", () =>
  runTest(
    Effect.gen(function* refinementFailed() {
      const refinements = yield* counted(failingWith("jev down"));
      const ask = refinementsFail(scoringAll(BARELY), refinements.ask);
      const result = yield* trim({ ...TAIL, output: LONG }, ask, { maxChars: LARGE_BUDGET });
      const calls = yield* refinements.calls;

      expect([calls > NONE, result.output === LONG, result.trimmed, result.decision]).toEqual([
        true,
        true,
        false,
        "budget_unfit",
      ]);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-budget-test.serial-lines */
const SERIAL_LINES = 12_000;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.serial-at */
const SERIAL_AT = 6840;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.milliseconds */
const MILLISECONDS = 400;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.wanted */
const WANTED = 0.97;
/** @hime5 cc-jev-pruner.hooks-output-budget-test.unwanted */
const UNWANTED = 0.02;

/** @hime5 cc-jev-pruner.hooks-output-budget-test.serial-log */
const serialLog = joined(
  linesOf(SERIAL_LINES, (index) =>
    choose(
      index === SERIAL_AT,
      "item-4821 qty=13 bin=Z9 serial=SN-88431-XQ status=quarantined",
      `INFO request ${String(index)} served in ${String(index % MILLISECONDS)}ms`,
    ),
  ),
);

test("the biggest chunks shrink first so a wanted chunk survives a tight budget", () =>
  runTest(
    Effect.gen(function* biggestFirst() {
      const result = yield* trim(
        {
          command: "tail -n +1 app.log",
          goal: "Find the serial number of the quarantined item.",
          output: serialLog,
        },
        scoring((id) => choose(id === "c115", WANTED, UNWANTED)),
        { maxChars: LARGE_BUDGET },
      );

      expect([contains(result.output, "SN-88431-XQ"), result.charsAfter <= LARGE_BUDGET]).toEqual([
        true,
        true,
      ]);
    }),
  ));
