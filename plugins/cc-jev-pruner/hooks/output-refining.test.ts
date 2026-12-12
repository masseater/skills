import { expect, test } from "claude-code/testing";

import { choose } from "./choose.js";
import { JevFailed } from "./jev.js";
import type { Ask } from "./jev.js";
import {
  contains,
  counted,
  isRefinement,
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
import { allKept, around, importantAsk, LAST, progressWith } from "./progress.test.support.js";
import { Array as Arr, Effect, Option, Ref, Schema, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-refining-test.error-at */
const ERROR_AT = 850;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.boundary-error-at */
const BOUNDARY_ERROR_AT = 839;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.summary-at */
const SUMMARY_AT = 1200;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.budget */
const BUDGET = 1900;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.tight-budget */
const TIGHT_BUDGET = 1300;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.kept-chunks */
const KEPT_CHUNKS = 3;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.chunk-lines */
const CHUNK_LINES = 20;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.second-chunk-end */
const SECOND_CHUNK_END = 39;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.third-chunk-start */
const THIRD_CHUNK_START = 40;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.third-chunk-end */
const THIRD_CHUNK_END = 59;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.dropped-rows */
const DROPPED_ROWS = [CHUNK_LINES, SECOND_CHUNK_END, THIRD_CHUNK_START, THIRD_CHUNK_END] as const;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.diagnostics */
const DIAGNOSTICS = 1200;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.diagnostic-words */
const DIAGNOSTIC_WORDS = 20;
/** @hime5 cc-jev-pruner.hooks-output-refining-test.small-state */
const SMALL_STATE = 1000;

/** @hime5 cc-jev-pruner.hooks-output-refining-test.blocked */
const BLOCKED = progressWith(
  new Map([
    [ERROR_AT, "ERROR: deployment blocked by a read-only directory."],
    [LAST, "Build failed. Exit status: 1"],
  ]),
);

test("fully disposable refined chunks join into omitted runs", () =>
  runTest(
    Effect.gen(function* joinedRuns() {
      const result = yield* trim(
        {
          command: "build",
          goal: "Report the failure.",
          output: joined(BLOCKED),
          fullOutputPath: "/logs/full.txt",
        },
        importantAsk(["c2", "c3"]),
        { maxChars: TIGHT_BUDGET },
      );

      expect([
        result.trimmed,
        result.kept,
        result.charsAfter <= TIGHT_BUDGET,
        allKept(result.output, BLOCKED, [NONE, ...around(ERROR_AT), LAST - ONE, LAST]),
        pipe(
          DROPPED_ROWS,
          Arr.every((index) => !contains(result.output, lineAt(BLOCKED, index))),
        ),
        contains(result.output, "/logs/full.txt"),
      ]).toEqual([true, KEPT_CHUNKS, true, true, true, true]);
    }),
  ));

test("context across chunk edges stays even when Jev drops every line", () =>
  runTest(
    Effect.gen(function* edges() {
      const lines = progressWith(
        new Map([
          [BOUNDARY_ERROR_AT, "ERROR: failure on a chunk boundary."],
          [SUMMARY_AT, "Summary: 42 cases failed"],
        ]),
      );
      const result = yield* trim(
        { command: "build", goal: "Report failures.", output: joined(lines) },
        scoringAll(NONE),
        { maxChars: BUDGET },
      );

      expect([
        result.trimmed,
        allKept(result.output, lines, [
          NONE,
          ...around(BOUNDARY_ERROR_AT),
          ...around(SUMMARY_AT),
          LAST,
        ]),
      ]).toEqual([true, true]);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-refining-test.diagnosed */
const Diagnosed = Schema.Struct({ diagnosticsAndResults: Schema.Array(Schema.String) });
const decodeDiagnosed = Schema.decodeUnknownOption(Diagnosed);

const diagnosticsOf = (state: object): readonly string[] =>
  pipe(
    decodeDiagnosed(state),
    Option.map((found) => found.diagnosticsAndResults),
    Option.getOrElse((): readonly string[] => []),
  );

/** @hime5 cc-jev-pruner.hooks-output-refining-test.watched */
interface Watched {
  readonly refinements: Ref.Ref<number>;
  readonly diagnostics: Ref.Ref<boolean>;
}

const diagnosticAsk =
  (watched: Watched, expected: readonly string[]): Ask =>
  (state, questions) =>
    Effect.gen(function* diagnosed() {
      const same = Arr.join(diagnosticsOf(state), "\n") === Arr.join(expected, "\n");
      yield* Ref.update(watched.diagnostics, (before) => before && same);
      yield* Ref.update(
        watched.refinements,
        (count) => count + choose(isRefinement(questions), ONE, NONE),
      );
      return yield* importantAsk([])(state, questions);
    });

test("the final failure is in every request while early chunks are scored", () =>
  runTest(
    Effect.gen(function* finalFailure() {
      const watched = { refinements: yield* Ref.make(NONE), diagnostics: yield* Ref.make(true) };
      const expected = [lineAt(BLOCKED, ERROR_AT), lineAt(BLOCKED, LAST)];
      const result = yield* trim(
        {
          command: "build",
          goal: "Report the deployment blocker and exit status.",
          output: joined(BLOCKED),
        },
        diagnosticAsk(watched, expected),
        { maxChars: BUDGET },
      );

      expect([
        yield* Ref.get(watched.diagnostics),
        (yield* Ref.get(watched.refinements)) > NONE,
        result.trimmed,
        allKept(result.output, BLOCKED, [ERROR_AT, LAST]),
        result.charsAfter <= BUDGET,
      ]).toEqual([true, true, true, true, true]);
    }),
  ));

test("output stays whole when the diagnostics cannot fit the scoring budget", () =>
  runTest(
    Effect.gen(function* tooManyDiagnostics() {
      const output = joined(
        linesOf(
          DIAGNOSTICS,
          (index) => `ERROR ${String(index)}: ${repeated("diagnostic ", DIAGNOSTIC_WORDS)}`,
        ),
      );
      const jev = yield* counted(() =>
        Effect.fail(JevFailed.make({ reason: "unexpected scoring request" })),
      );
      const result = yield* trim({ command: "build", goal: "Inspect failures.", output }, jev.ask, {
        maxChars: BUDGET,
        maxStateTokens: SMALL_STATE,
      });
      const calls = yield* jev.calls;

      expect([calls, result.output === output, result.trimmed]).toEqual([NONE, true, false]);
    }),
  ));
