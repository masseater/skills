import { expect, test } from "claude-code/testing";

import type { Engine } from "./engine.ts";
import type { TrimFailure } from "./output-trim.ts";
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
} from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, pipe } from "./vendor/effect.js";

const MIN_TOKENS = 10_000;
const LISTING_LINES = 400;
const LISTING_BUDGET = 4000;
const NOISE_LINES = 400;
const NOISE_WORDS = 30;
const FAILURE_AT = 200;
const SMALLEST_BUDGET = 1000;
const FITTING_BUDGET = 2000;
const LARGEST_BUDGET = 4000;
const BUDGETS = [SMALLEST_BUDGET, FITTING_BUDGET, LARGEST_BUDGET] as const;
const FAILURES = [
  "ERROR worker-3 failed to link checkout_v2",
  "TypeError: Cannot read properties of undefined",
  "error: could not find a version satisfying pandas==99.9",
  "7 high severity vulnerabilities found",
  "payments checkout-77 0/1 CrashLoopBackOff 14 22m",
] as const;
const SOURCE_LINES = 2000;
const SOURCE_FAILURE_AT = 1500;
const SOURCE_BUDGET = 6000;
const SOURCE_FAILURE =
  "src/checkout/parser.ts:88: error: Cannot read properties of undefined (reading discount)";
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

test("a reported failure and its neighbours stay at every budget", () =>
  runTest(
    Effect.gen(function* failures() {
      const cases = pipe(
        BUDGETS,
        Arr.flatMap((maxChars) =>
          pipe(
            FAILURES,
            Arr.map((line) => failureKept(maxChars, line)),
          ),
        ),
      );
      const results = yield* Effect.all(cases, { concurrency: 1 });

      expect(
        pipe(
          results,
          Arr.flatten,
          Arr.every((check) => check === true),
        ),
      ).toBe(true);
    }),
  ));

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
