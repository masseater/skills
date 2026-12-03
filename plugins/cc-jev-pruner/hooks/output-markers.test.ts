import { expect, test } from "claude-code/testing";

import { classifyInformation, isProtectedLine } from "./bash-retention.ts";
import { choose } from "./choose.ts";
import type { Ask } from "./jev.ts";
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
  trim,
} from "./output.test.support.ts";
import {
  Array as Arr,
  Effect,
  Option,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

const LINES = 1800;
const LAST = 1799;
const UNCERTAIN_AT = 400;
const FIRST_FAILURE = 350;
const FAILURE_GAP = 300;
const FAILURE_COUNT = 5;
const FAILURE_LINES = Arr.makeBy(FAILURE_COUNT, (index) => FIRST_FAILURE + index * FAILURE_GAP);
const CACHED_WORDS = 6;
const NESTING = 8;
const FITTING = 2175;
const TOO_SMALL = 700;
const UNCERTAIN = 0.11;
const NOISE = 0.01;
const PARTS = 2;

const runnerLine = (index: number): string => {
  if (Arr.contains(FAILURE_LINES, index)) {
    return `FAILED tests/test_items.py::test_item_${String(index)} - assert 1 == 2`;
  }
  if (index === UNCERTAIN_AT) {
    return "item 400: uncertain detail that must remain available";
  }
  if (index === LAST) {
    return "Tests: 1795 passed, 5 failed";
  }
  return `progress: item ${String(index)} completed; ${repeated("cached ", CACHED_WORDS)}`;
};

const RUNNER = linesOf(LINES, (index) => runnerLine(index));
const PATH = `/project/${repeated("nested-directory/", NESTING)}full.txt`;
const INPUT = {
  command: "pytest -vv",
  goal: "Report failures and totals.",
  output: joined(RUNNER),
  fullOutputPath: PATH,
};

const Chunks = Schema.Struct({
  chunks: Schema.Array(Schema.Struct({ id: Schema.String, text: Schema.String })),
});
const decodeChunks = Schema.decodeUnknownOption(Chunks);

const chunkTexts = (state: object): ReadonlyMap<string, string> =>
  new Map(
    pipe(
      decodeChunks(state),
      Option.map((found) => found.chunks),
      Option.getOrElse(() => []),
      Arr.map((chunk) => [chunk.id, chunk.text] as const),
    ),
  );

const uncertainAsk: Ask = (state, questions) => {
  const texts = chunkTexts(state);
  const scored = (id: string): number =>
    choose(contains(texts.get(id) ?? "", "uncertain detail"), UNCERTAIN, NOISE);
  return Effect.succeed(
    pipe(
      answersFor(questions, scored),
      Rec.filter((_answer, id) => texts.has(id)),
    ),
  );
};

const RUNNER_LINES = [
  ["test_cart.py::test_regular_total[0] PASSED [  0%]", "progress"],
  ["================ 1800 passed in 2.3s ================", "result"],
  ["================ 1799 passed, 1 failed in 2.3s ================", "diagnostic"],
  ["src/settings.ts(1,14): error TS2322: Type string is not assignable to number.", "diagnostic"],
  ["E       assert 7 == 10", "diagnostic"],
] as const;

test("real runner output is classified", () => {
  const found = pipe(
    RUNNER_LINES,
    Arr.map(([line]) => [isProtectedLine(line), classifyInformation(line)] as const),
  );
  const expected = pipe(
    RUNNER_LINES,
    Arr.map(([, category]) => [category !== "progress", category] as const),
  );

  expect(found).toEqual(expected);
});

const keptIndexes = [
  NONE,
  UNCERTAIN_AT,
  LAST,
  ...pipe(
    FAILURE_LINES,
    Arr.flatMap((at) => [at - ONE, at, at + ONE]),
  ),
];

test("compact markers fit kept facts by naming the archive once", () =>
  runTest(
    Effect.gen(function* compact() {
      const legacy = yield* trim(INPUT, uncertainAsk, { maxChars: FITTING });
      const result = yield* trim(INPUT, uncertainAsk, { maxChars: FITTING, compactMarkers: true });

      expect([
        legacy.trimmed,
        result.trimmed,
        result.charsAfter <= FITTING,
        Str.split(PATH)(result.output).length,
        contains(result.output, "retained lines verbatim; omissions marked"),
        pipe(
          keptIndexes,
          Arr.every((index) => contains(result.output, lineAt(RUNNER, index))),
        ),
      ]).toEqual([false, true, true, PARTS, true, true]);
    }),
  ));

test("compact markers still leave output whole when kept content cannot fit", () =>
  runTest(
    Effect.gen(function* unfit() {
      const result = yield* trim(INPUT, uncertainAsk, {
        maxChars: TOO_SMALL,
        compactMarkers: true,
      });

      expect([result.trimmed, result.output === INPUT.output]).toEqual([false, true]);
    }),
  ));
