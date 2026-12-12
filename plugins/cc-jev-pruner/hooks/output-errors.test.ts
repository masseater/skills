import { expect, test } from "claude-code/testing";

import type { Engine } from "./engine.js";
import type { TrimFailure } from "./output-trim.js";
import {
  BARELY,
  contains,
  counted,
  joined,
  lineAt,
  linesOf,
  NONE,
  ONE,
  repeated,
  runTest,
  scoringAll,
  trim,
} from "./output.test.support.js";
import { estimateTokens } from "./tokens.js";
import { Array as Arr, Effect, Option, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-errors-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.listing-lines */
const LISTING_LINES = 400;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.listing-budget */
const LISTING_BUDGET = 4000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.noise-lines */
const NOISE_LINES = 400;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.noise-words */
const NOISE_WORDS = 30;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.failure-at */
const FAILURE_AT = 200;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.smallest-budget */
const SMALLEST_BUDGET = 1000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.fitting-budget */
const FITTING_BUDGET = 2000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.largest-budget */
const LARGEST_BUDGET = 4000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.failures */
const FAILURES = [
  "ERROR worker-3 failed to link checkout_v2",
  "TypeError: Cannot read properties of undefined",
  "error: could not find a version satisfying pandas==99.9",
  "7 high severity vulnerabilities found",
  "payments checkout-77 0/1 CrashLoopBackOff 14 22m",
] as const;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.source-lines-2 */
const SOURCE_LINES = 2000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.source-failure-at */
const SOURCE_FAILURE_AT = 1500;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.source-budget */
const SOURCE_BUDGET = 6000;
/** @hime5 cc-jev-pruner.hooks-output-errors-test.source-failure */
const SOURCE_FAILURE =
  "src/checkout/parser.ts:88: error: Cannot read properties of undefined (reading discount)";
/** @hime5 cc-jev-pruner.hooks-output-errors-test.grep */
const GREP = { command: "grep -rn export src/", goal: "list the exports" };

test("a file listing full of error-named files is not kept as errors", () =>
  runTest(
    Effect.gen(function* listing() {
      const output = joined(
        linesOf(
          LISTING_LINES,
          (index) =>
            `-rw-r--r--  1 me staff  ${String(index)} Sep 18 node_modules/serialize-error/error-${String(index)}.js`,
        ),
      );
      const result = yield* trim(
        { command: "ls -laR node_modules", goal: "check the tree", output },
        scoringAll(BARELY),
        { maxChars: LISTING_BUDGET },
      );

      expect(result.charsAfter <= LISTING_BUDGET).toBe(true);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-errors-test.noise */
const noise = linesOf(
  NOISE_LINES,
  (index) =>
    `[${String(index)}] compiled module ${String(index)} ${repeated("cache ", NOISE_WORDS)}`,
);

const withFailure = (lines: readonly string[], at: number, line: string): readonly string[] =>
  pipe(
    lines,
    Arr.replace(at, line),
    Option.getOrElse(() => lines),
  );

const failureKept = (
  maxChars: number,
  line: string,
): Effect.Effect<readonly unknown[], TrimFailure, Engine> => {
  const rows = withFailure(noise, FAILURE_AT, line);
  const output = joined(rows);
  const fits = maxChars >= FITTING_BUDGET;
  return Effect.map(
    trim({ command: "build", goal: "fix the build", output }, scoringAll(BARELY), { maxChars }),
    (result) => [
      estimateTokens(output) > MIN_TOKENS,
      contains(result.output, line),
      contains(result.output, lineAt(rows, FAILURE_AT - ONE)),
      contains(result.output, lineAt(rows, FAILURE_AT + ONE)),
      result.trimmed === fits,
      (fits && result.charsAfter <= maxChars) || (!fits && result.output === output),
      fits === (result.decision === "pruned"),
    ],
  );
};

const failuresKeptAt = (maxChars: number): Promise<void> =>
  runTest(
    Effect.gen(function* failures() {
      const results = yield* Effect.all(
        pipe(
          FAILURES,
          Arr.map((line) => failureKept(maxChars, line)),
        ),
        { concurrency: 1 },
      );

      expect(
        pipe(
          results,
          Arr.flatten,
          Arr.every((check) => check === true),
        ),
      ).toBe(true);
    }),
  );

test("a reported failure and its neighbours stay whole when the budget is too small to trim", () =>
  failuresKeptAt(SMALLEST_BUDGET));

test("a reported failure and its neighbours stay when the output is trimmed to fit", () =>
  failuresKeptAt(FITTING_BUDGET));

test("a reported failure and its neighbours stay at the largest budget", () =>
  failuresKeptAt(LARGEST_BUDGET));

/** @hime5 cc-jev-pruner.hooks-output-errors-test.source-lines */
const sourceLines = linesOf(
  SOURCE_LINES,
  (index) =>
    `src/module_${String(index)}/index.ts:${String(index)}:export const thing${String(index)} = ${String(index)};`,
);

test("source excerpts stay whole without asking Jev", () =>
  runTest(
    Effect.gen(function* sources() {
      const jev = yield* counted(scoringAll(NONE));
      const output = joined(sourceLines);
      const result = yield* trim({ ...GREP, output }, jev.ask, { maxChars: SOURCE_BUDGET });
      const calls = yield* jev.calls;

      expect([
        estimateTokens(output) > MIN_TOKENS,
        result.output === output,
        result.trimmed,
        calls,
        result.decision,
      ]).toEqual([true, true, false, NONE, "document"]);
    }),
  ));

test("source excerpts and a failure among them stay whole", () =>
  runTest(
    Effect.gen(function* sourceFailure() {
      const jev = yield* counted(scoringAll(NONE));
      const output = joined(withFailure(sourceLines, SOURCE_FAILURE_AT, SOURCE_FAILURE));
      const result = yield* trim({ ...GREP, output }, jev.ask, { maxChars: SOURCE_BUDGET });
      const calls = yield* jev.calls;

      expect([result.output === output, result.trimmed, calls, result.decision]).toEqual([
        true,
        false,
        NONE,
        "document",
      ]);
    }),
  ));
