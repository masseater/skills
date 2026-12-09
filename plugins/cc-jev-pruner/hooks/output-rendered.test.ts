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

/** @hime5 cc-jev-pruner.hooks-output-rendered-test.min-tokens */
const MIN_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.keep */
const KEEP = 0.99;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.drop */
const DROP = 0.01;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.rows */
const ROWS = 60;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.row-chars */
const ROW_CHARS = 1400;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.error-row */
const ERROR_ROW = 10;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.budget */
const BUDGET = 8000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.wide-budget */
const WIDE_BUDGET = 40_000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.items */
const ITEMS = 2000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.item-chars */
const ITEM_CHARS = 15;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.chunk-lines */
const CHUNK_LINES = 20;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.pair */
const PAIR = 2;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.shards */
const SHARDS = 300;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.shard-gap */
const SHARD_GAP = 100;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.shard-at */
const SHARD_AT = 50;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.shard-chars */
const SHARD_CHARS = 200;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.padding */
const PADDING = 3;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.large-chunks */
const LARGE_CHUNKS = 100;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.shard-budget */
const SHARD_BUDGET = 35_000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.failures */
const FAILURES = 600;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.failure-words */
const FAILURE_WORDS = 20;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.small-budget */
const SMALL_BUDGET = 1000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.serial-rows */
const SERIAL_ROWS = 300;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.serial-at */
const SERIAL_AT = 130;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.messages */
const MESSAGES = 30;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.message-words */
const MESSAGE_WORDS = 200;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.state-tokens */
const STATE_TOKENS = 8000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.serial-budget */
const SERIAL_BUDGET = 20_000;
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.path */
const PATH = ".claude/fast-jev-output/bash-test.txt";
/** @hime5 cc-jev-pruner.hooks-output-rendered-test.needle */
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

/** @hime5 cc-jev-pruner.hooks-output-rendered-test.item-lines */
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

/** @hime5 cc-jev-pruner.hooks-output-rendered-test.shard-lines */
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

/** @hime5 cc-jev-pruner.hooks-output-rendered-test.serial-lines */
const SERIAL_LINES = linesOf(SERIAL_ROWS, (index) =>
  choose(index === SERIAL_AT, NEEDLE, `item ${String(index)} ${repeated("x", SHARD_CHARS)}`),
);

/** @hime5 cc-jev-pruner.hooks-output-rendered-test.serial-messages */
const SERIAL_MESSAGES = [
  ...Arr.makeBy(MESSAGES, () => ({
    role: "assistant" as const,
    text: repeated("details ", MESSAGE_WORDS),
    toolUses: [],
  })),
  { role: "user" as const, text: "retain serial", toolUses: [] },
];

/** @hime5 cc-jev-pruner.hooks-output-rendered-test.refining */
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
