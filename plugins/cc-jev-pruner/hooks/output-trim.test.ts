import { expect, test } from "claude-code/testing";

import { JevFailed } from "./jev.ts";
import type { Ask } from "./jev.ts";
import {
  answersFor,
  contains,
  counted,
  DROP,
  failingWith,
  failureOf,
  joined,
  KEEP,
  linesOf,
  NONE,
  ONE,
  OVERFLOW,
  repeated,
  runTest,
  scoring,
  scoringAll,
  stateTokensOf,
  trim,
} from "./output.test.support.ts";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Record as Rec,
  Ref,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-trim-test.no-tokens */
const NO_TOKENS = 0;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.overflowed */
const OVERFLOWED = JevFailed.make({ reason: OVERFLOW });
/** @hime5 cc-jev-pruner.hooks-output-trim-test.lines */
const LINES = 200;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.words */
const WORDS = 55;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.chunk-lines */
const CHUNK_LINES = 20;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.chunks */
const CHUNKS = 10;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.kept */
const KEPT = 3;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.dropped */
const DROPPED = 7;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.second */
const SECOND = 2;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.last-chunk */
const LAST_CHUNK = 10;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.first-dropped-run */
const FIRST_DROPPED_RUN = 4;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.last-dropped-run */
const LAST_DROPPED_RUN = 9;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.dropped-run-chunks */
const DROPPED_RUN_CHUNKS = 6;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.dropped-run-joins */
const DROPPED_RUN_JOINS = 5;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.attempts */
const ATTEMPTS = 3;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.sequence */
const SEQUENCE = 20_000;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.default-state-tokens */
const DEFAULT_STATE_TOKENS = 25_000;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.small-state-tokens */
const SMALL_STATE_TOKENS = 5000;
/** @hime5 cc-jev-pruner.hooks-output-trim-test.full-output */
const FULL_OUTPUT = ".claude/full.txt";
/** @hime5 cc-jev-pruner.hooks-output-trim-test.run */
const RUN = { command: "run command", goal: "test" };

const cacheLines = (): readonly string[] =>
  linesOf(LINES, (index) => `line-${String(index + ONE)} ${repeated("cache ", WORDS)}`);

const chunkText = (lines: readonly string[], number: number): string =>
  joined(pipe(lines, Arr.drop((number - ONE) * CHUNK_LINES), Arr.take(CHUNK_LINES)));

const keptIn =
  (ids: readonly string[]) =>
  (id: string): number => {
    if (Arr.contains(ids, id)) {
      return KEEP;
    }
    return DROP;
  };

test("short output passes through without asking Jev", () =>
  runTest(
    Effect.gen(function* shortOutput() {
      const jev = yield* counted(scoringAll(NONE));
      const output = "short output";
      const result = yield* trim({ command: "printf short", goal: "test", output }, jev.ask);
      const calls = yield* jev.calls;

      expect(calls).toBe(NONE);
      expect(result).toEqual({
        output,
        trimmed: false,
        decision: "below_threshold",
        chunks: NONE,
        kept: NONE,
        dropped: NONE,
        charsBefore: output.length,
        charsAfter: output.length,
        scores: [],
      });
    }),
  ));

const markerFor = (lines: number, chars: number): string =>
  `[fast-jev-output trimmed ${String(lines)} lines (${String(chars)} chars); full output: ${FULL_OUTPUT} (Read or grep it if needed)]`;

const middleChars = (lines: readonly string[]): number =>
  pipe(
    Arr.range(FIRST_DROPPED_RUN, LAST_DROPPED_RUN),
    Arr.map((number) => chunkText(lines, number).length),
    Num.sumAll,
  );

const positionsOf =
  (output: string, lines: readonly string[]) =>
  (number: number): number =>
    Option.getOrElse(Str.indexOf(chunkText(lines, number))(output), () => NONE);

const expectMarkersAndOrder = (output: string, lines: readonly string[]): void => {
  const run = markerFor(CHUNK_LINES * DROPPED_RUN_CHUNKS, middleChars(lines) + DROPPED_RUN_JOINS);
  const at = positionsOf(output, lines);
  const second = markerFor(CHUNK_LINES, chunkText(lines, SECOND).length);

  expect([
    contains(output, second),
    contains(output, run),
    at(ONE) < at(KEPT) && at(KEPT) < at(LAST_CHUNK),
  ]).toEqual([true, true, true]);
};

test("selected chunks stay and dropped runs collapse into markers", () =>
  runTest(
    Effect.gen(function* collapsed() {
      const jev = yield* counted(scoring(keptIn(["c1", "c3"])));
      const lines = cacheLines();
      const result = yield* trim(
        { ...RUN, output: joined(lines), fullOutputPath: FULL_OUTPUT },
        jev.ask,
        { chunkLines: CHUNK_LINES },
      );
      const made = yield* jev.calls;

      expect([result.trimmed, result.chunks, result.kept, result.dropped, made]).toEqual([
        true,
        CHUNKS,
        KEPT,
        DROPPED,
        ONE,
      ]);

      Arr.last(result.scores)
        .pipe(
          Option.getOrElse(() => NONE),
          expect,
        )
        .toBe(DROP);

      expectMarkersAndOrder(result.output, lines);
    }),
  ));

test("the original output comes back when every chunk is kept", () =>
  runTest(
    Effect.gen(function* allKept() {
      const output = joined(cacheLines());
      const result = yield* trim({ ...RUN, output }, scoringAll(KEEP), { chunkLines: CHUNK_LINES });

      expect([result.trimmed, result.decision, result.output === output]).toEqual([
        false,
        "kept_all",
        true,
      ]);
    }),
  ));

test("a failing Jev call fails the trim", () =>
  runTest(
    Effect.gen(function* failing() {
      const reason = yield* failureOf(
        { ...RUN, output: joined(cacheLines()) },
        failingWith("network unavailable"),
        { chunkLines: CHUNK_LINES },
      );

      expect(reason).toBe("network unavailable");
    }),
  ));

const overflowOnce =
  (calls: Ref.Ref<number>): Ask =>
  (_state, questions) =>
    calls.pipe(
      Ref.updateAndGet((count) => count + ONE),
      Effect.flatMap((count) => {
        if (count === ONE) {
          return Effect.fail(OVERFLOWED);
        }
        return Effect.succeed(answersFor(questions, keptIn(["c1", "c10"])));
      }),
    );

test("a context overflow is retried with a smaller state", () =>
  runTest(
    Effect.gen(function* retried() {
      const calls = yield* Ref.make(NONE);
      const result = yield* trim({ ...RUN, output: joined(cacheLines()) }, overflowOnce(calls), {
        chunkLines: CHUNK_LINES,
      });
      const made = yield* Ref.get(calls);

      expect([result.trimmed, made > ONE]).toEqual([true, true]);
    }),
  ));

const counts = (
  seen: ReadonlyMap<string, number>,
  ids: readonly string[],
): ReadonlyMap<string, number> =>
  new Map([
    ...seen,
    ...pipe(
      ids,
      Arr.map((id) => [id, (seen.get(id) ?? NONE) + ONE] as const),
    ),
  ]);

const alwaysOverflow =
  (attempts: Ref.Ref<ReadonlyMap<string, number>>): Ask =>
  (_state, questions) =>
    attempts.pipe(
      Ref.update((seen) => counts(seen, Rec.keys(questions))),
      Effect.andThen(Effect.fail(OVERFLOWED)),
    );

test("retries stop when the context keeps overflowing", () =>
  runTest(
    Effect.gen(function* bounded() {
      const attempts = yield* Ref.make<ReadonlyMap<string, number>>(new Map());
      const reason = yield* failureOf(
        { ...RUN, output: joined(cacheLines()) },
        alwaysOverflow(attempts),
        { chunkLines: CHUNK_LINES },
      );
      const seen = yield* Ref.get(attempts);

      expect(contains(reason, "max_tokens_exceeded")).toBe(true);
      expect(Arr.fromIterable(seen.values())).toEqual(Arr.makeBy(CHUNKS, () => ATTEMPTS));
    }),
  ));

const recordingStates =
  (sizes: Ref.Ref<readonly number[]>): Ask =>
  (state, questions) =>
    sizes.pipe(
      Ref.update((seen) => [...seen, stateTokensOf(state)]),
      Effect.as(answersFor(questions, () => DROP)),
    );

/** @hime5 cc-jev-pruner.hooks-output-trim-test.sequence-run */
const SEQUENCE_RUN = {
  command: "seq 1 20000",
  goal: "",
  output: joined(linesOf(SEQUENCE, (index) => String(index + ONE))),
};

test("digit-heavy output fits the state budget", () =>
  runTest(
    Effect.gen(function* digits() {
      const defaults = yield* Ref.make<readonly number[]>([]);
      const result = yield* trim(SEQUENCE_RUN, recordingStates(defaults));
      const small = yield* Ref.make<readonly number[]>([]);
      yield* trim(SEQUENCE_RUN, recordingStates(small), { maxStateTokens: SMALL_STATE_TOKENS });
      const defaultSizes = yield* Ref.get(defaults);
      const smallSizes = yield* Ref.get(small);
      const largest = Arr.reduce(defaultSizes, NO_TOKENS, Num.max);
      const smallest = Arr.reduce(smallSizes, NO_TOKENS, Num.max);

      expect([
        result.trimmed,
        contains(result.output, "1\n2"),
        contains(result.output, "19999\n20000"),
        largest <= DEFAULT_STATE_TOKENS,
        smallest < largest,
      ]).toEqual([true, true, true, true, true]);
    }),
  ));
