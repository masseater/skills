import { expect, test } from "claude-code/testing";

import { choose } from "./choose.ts";
import type { Engine } from "./engine.ts";
import type { Ask, Questions } from "./jev.ts";
import type { TrimFailure } from "./output-trim.ts";
import {
  answersFor,
  chunkHas,
  contains,
  historyOf,
  isRefinement,
  joined,
  linesOf,
  NONE,
  ONE,
  repeated,
  runTest,
  scoring,
  scoringAll,
  stateTokensOf,
  trim,
} from "./output.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Record as Rec, Ref, String as Str, pipe } from "./vendor/effect.js";

const MIN_TOKENS = 10_000;
const KEEP = 0.99;
const DROP = 0.01;
const ROWS = 60;
const ROW_CHARS = 1400;
const ERROR_ROW = 10;
const BUDGET = 8000;
const WIDE_BUDGET = 40_000;
const ITEMS = 2000;
const ITEM_CHARS = 15;
const CHUNK_LINES = 20;
const PAIR = 2;
const SHARDS = 300;
const SHARD_GAP = 100;
const SHARD_AT = 50;
const SHARD_CHARS = 200;
const PADDING = 3;
const LARGE_CHUNKS = 100;
const SHARD_BUDGET = 35_000;
const FAILURES = 600;
const FAILURE_WORDS = 20;
const SMALL_BUDGET = 1000;
const SERIAL_ROWS = 300;
const SERIAL_AT = 130;
const MESSAGES = 30;
const MESSAGE_WORDS = 200;
const STATE_TOKENS = 8000;
const SERIAL_BUDGET = 20_000;
const PATH = ".claude/fast-jev-output/bash-test.txt";
const NEEDLE = "serial=SN-88431-XQ";

test("an oversized chunk that cannot fit leaves the output whole", () =>
  runTest(
    Effect.gen(function* oversized() {
      const lines = linesOf(ROWS, (index) =>
        choose(
          index === ERROR_ROW,
          "ERROR: unique failure NEEDLE",
          `row ${String(index)} ${repeated("x", ROW_CHARS)}`,
        ),
      );
      const output = joined(lines);
      const result = yield* trim(
        { command: "build", goal: "Find the error", output },
        scoringAll(KEEP),
        {
          maxChars: BUDGET,
        },
      );

      expect([result.output === output, result.trimmed, result.decision]).toEqual([
        true,
        false,
        "budget_unfit",
      ]);
    }),
  ));

const ITEM_LINES = linesOf(
  ITEMS,
  (index) => `INFO item ${String(index)} ${repeated("x", ITEM_CHARS)}`,
);

const oddChunks = (id: string): number =>
  choose(Str.startsWith("g")(id) || Number(Str.slice(ONE)(id)) % PAIR === ONE, KEEP, DROP);

const markersAt = (
  maxChars: number,
  trimmed: boolean,
): Effect.Effect<readonly unknown[], TrimFailure, Engine> =>
  Effect.map(
    trim(
      { command: "build", goal: "g", output: joined(ITEM_LINES), fullOutputPath: PATH },
      scoring(oddChunks),
      {
        maxChars,
      },
    ),
    (result) => [
      result.trimmed === trimmed,
      pipe(
        ITEM_LINES,
        Arr.every(
          (line, index) =>
            Math.floor(index / CHUNK_LINES) % PAIR !== NONE || contains(result.output, line),
        ),
      ),
      choose(
        trimmed,
        contains(result.output, `full output: ${PATH}`) &&
          Str.length(result.output) <= maxChars &&
          result.dropped > NONE &&
          result.decision === "pruned",
        result.output === joined(ITEM_LINES) && result.decision === "budget_unfit",
      ),
      result.charsAfter === Str.length(result.output),
    ],
  );

test("needed chunks stay and omission markers count toward the budget", () =>
  runTest(
    Effect.gen(function* markers() {
      const tight = yield* markersAt(BUDGET, false);
      const wide = yield* markersAt(WIDE_BUDGET, true);

      expect([tight, wide]).toEqual([
        [true, true, true, true],
        [true, true, true, true],
      ]);
    }),
  ));

const SHARD_LINES = linesOf(SHARDS, (index) =>
  choose(
    index % SHARD_GAP === SHARD_AT,
    `ERROR: shard ${String(index)} is unavailable`,
    `INFO ${Str.padStart(PADDING, "0")(String(index))} ${repeated("x", SHARD_CHARS)}`,
  ),
);

const namesItsChunk = (questions: Questions): boolean =>
  pipe(
    Rec.toEntries(questions),
    Arr.every(([id, question]) => contains(question.instructions, `Chunk ${id} `)),
  );

test("shrinking inside chunks is kept even when no whole chunk is dropped", () =>
  runTest(
    Effect.gen(function* withinChunks() {
      const output = joined(SHARD_LINES);
      const named = yield* Ref.make(true);
      const refinements = yield* Ref.make(NONE);
      const ask: Ask = (_state, questions) =>
        Effect.gen(function* refined() {
          yield* Ref.update(named, (before) => before && namesItsChunk(questions));
          yield* Ref.update(
            refinements,
            (count) => count + choose(isRefinement(questions), ONE, NONE),
          );
          return answersFor(questions, (id) => choose(Str.startsWith("g")(id), DROP, KEEP));
        });
      const result = yield* trim({ command: "build", goal: "g", output }, ask, {
        chunkLines: LARGE_CHUNKS,
        maxChars: SHARD_BUDGET,
      });
      const shards = linesOf(
        SHARDS / SHARD_GAP,
        (index) => `ERROR: shard ${String(index * SHARD_GAP + SHARD_AT)} is unavailable`,
      );

      expect([
        estimateTokens(output) > MIN_TOKENS,
        yield* Ref.get(named),
        (yield* Ref.get(refinements)) > NONE,
        result.dropped,
        result.trimmed,
        result.output === output,
        Str.length(result.output) <= SHARD_BUDGET,
        pipe(
          shards,
          Arr.every((line) => contains(result.output, line)),
        ),
      ]).toEqual([true, true, true, NONE, true, false, true, true]);
    }),
  ));

test("every failure stays when the failures alone exceed the budget", () =>
  runTest(
    Effect.gen(function* failures() {
      const output = joined(
        linesOf(
          FAILURES,
          (index) => `ERROR ${String(index)} ${repeated("detail ", FAILURE_WORDS)}`,
        ),
      );
      const result = yield* trim(
        { command: "build", goal: "Find all failures", output },
        scoringAll(KEEP),
        {
          maxChars: SMALL_BUDGET,
        },
      );

      expect([
        estimateTokens(output) > MIN_TOKENS,
        result.output === output,
        result.trimmed,
      ]).toEqual([true, true, false]);
    }),
  ));

const SERIAL_LINES = linesOf(SERIAL_ROWS, (index) =>
  choose(index === SERIAL_AT, NEEDLE, `item ${String(index)} ${repeated("x", SHARD_CHARS)}`),
);

const SERIAL_MESSAGES = [
  ...Arr.makeBy(MESSAGES, () => ({
    role: "assistant" as const,
    text: repeated("details ", MESSAGE_WORDS),
    toolUses: [],
  })),
  { role: "user" as const, text: "retain serial", toolUses: [] },
];

interface Refining {
  readonly withRequirement: Ref.Ref<boolean>;
  readonly largest: Ref.Ref<number>;
}

const requirementAsk =
  (refining: Refining): Ask =>
  (state, questions) =>
    Effect.gen(function* requirement() {
      const required = contains(historyOf(state), "retain serial");
      yield* Ref.update(
        refining.withRequirement,
        (before) => before || (required && isRefinement(questions)),
      );
      yield* Ref.update(refining.largest, (before) => Math.max(before, stateTokensOf(state)));
      return answersFor(questions, (id) =>
        choose(Str.startsWith("c")(id) || (required && chunkHas(state, id, NEEDLE)), KEEP, DROP),
      );
    });

test("refining a kept chunk uses every history segment", () =>
  runTest(
    Effect.gen(function* everySegment() {
      const refining = { withRequirement: yield* Ref.make(false), largest: yield* Ref.make(NONE) };
      const result = yield* trim(
        { command: "inventory", goal: "", output: joined(SERIAL_LINES), messages: SERIAL_MESSAGES },
        requirementAsk(refining),
        { chunkLines: LARGE_CHUNKS, maxStateTokens: STATE_TOKENS, maxChars: SERIAL_BUDGET },
      );

      expect([
        yield* Ref.get(refining.withRequirement),
        (yield* Ref.get(refining.largest)) <= STATE_TOKENS,
        result.trimmed,
        contains(result.output, NEEDLE),
        Str.length(result.output) <= SERIAL_BUDGET,
      ]).toEqual([true, true, true, true, true]);
    }),
  ));
