import { expect, test } from "claude-code/testing";

import { choose } from "./choose.ts";
import type { Engine } from "./engine.ts";
import { JevFailed } from "./jev.ts";
import type { Ask } from "./jev.ts";
import type { TrimFailure } from "./output-trim.ts";
import {
  answersFor,
  chunkHas,
  contains,
  counted,
  failureOf,
  joined,
  lineAt,
  linesOf,
  NONE,
  ONE,
  OVERFLOW,
  repeated,
  runTest,
  scoringAll,
  stateTokensOf,
  trim,
} from "./output.test.support.ts";
import { Array as Arr, Effect, Record as Rec, Ref, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-limits-test.items */
const ITEMS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.item-chars */
const ITEM_CHARS = 80;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.needle-at */
const NEEDLE_AT = 2010;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.tail-at */
const TAIL_AT = 3810;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.state-tokens */
const STATE_TOKENS = 25_000;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.keep */
const KEEP = 0.99;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.drop */
const DROP = 0.01;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.short-chars */
const SHORT_CHARS = 30;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.budget */
const BUDGET = 8000;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.retries */
const RETRIES = 2;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.modules */
const MODULES = 200;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.module-words */
const MODULE_WORDS = 55;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.messages */
const MESSAGES = 30;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.message-words */
const MESSAGE_WORDS = 200;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.small-state */
const SMALL_STATE = 6000;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.next-to-last */
const NEXT_TO_LAST = 2;
/** @hime5 cc-jev-pruner.hooks-output-limits-test.needle */
const NEEDLE = "serial=SN-88431-XQ";

const itemLine = (index: number): string => `item ${String(index)} ${repeated("z", ITEM_CHARS)}`;

/** @hime5 cc-jev-pruner.hooks-output-limits-test.item-lines */
const ITEM_LINES = linesOf(ITEMS, (index) => itemLine(index));

const withLine = (at: number, line: string): string =>
  joined(linesOf(ITEMS, (index) => choose(index === at, line, itemLine(index))));

/** @hime5 cc-jev-pruner.hooks-output-limits-test.needled */
interface Needled {
  readonly seen: Ref.Ref<boolean>;
  readonly largest: Ref.Ref<number>;
}

const needleAsk =
  (needled: Needled): Ask =>
  (state, questions) => {
    const relevant = (id: string): boolean => chunkHas(state, id, NEEDLE);
    return Effect.gen(function* needle() {
      const any = pipe(
        Rec.keys(questions),
        Arr.some((id) => relevant(id)),
      );
      yield* Ref.update(needled.seen, (before) => before || any);
      yield* Ref.update(needled.largest, (before) => Math.max(before, stateTokensOf(state)));
      return answersFor(questions, (id) => choose(relevant(id), KEEP, DROP));
    });
  };

test("a quiet needle beyond the start of a middle chunk is scored", () =>
  runTest(
    Effect.gen(function* quietNeedle() {
      const needled = { seen: yield* Ref.make(false), largest: yield* Ref.make(NONE) };
      const result = yield* trim(
        {
          command: "inventory",
          goal: "Find the target serial",
          output: withLine(NEEDLE_AT, NEEDLE),
        },
        needleAsk(needled),
      );
      const seen = yield* Ref.get(needled.seen);
      const largest = yield* Ref.get(needled.largest);

      expect([
        seen,
        largest <= STATE_TOKENS,
        result.trimmed,
        contains(result.output, NEEDLE),
      ]).toEqual([true, true, true, true]);
    }),
  ));

const unfitCalls = (extra: number): Effect.Effect<number, TrimFailure, Engine> =>
  Effect.gen(function* unfit() {
    const jev = yield* counted(scoringAll(KEEP));
    const output = joined(
      linesOf(ITEMS, (index) => `INFO item ${String(index)} ${repeated("x", SHORT_CHARS)}`),
    );
    yield* trim({ command: "build", goal: "g", output }, jev.ask, {
      maxChars: BUDGET,
      maxScoringRequests: extra,
    });
    return yield* jev.calls;
  });

test("no request goes out when the allowed requests cannot cover the output", () =>
  runTest(
    Effect.gen(function* noRequest() {
      const none = yield* unfitCalls(NONE);
      const one = yield* unfitCalls(ONE);

      expect([none, one]).toEqual([NONE, NONE]);
    }),
  ));

test("token-limit retries share the request limit", () =>
  runTest(
    Effect.gen(function* shared() {
      const jev = yield* counted(() => Effect.fail(JevFailed.make({ reason: OVERFLOW })));
      const output = Str.repeat(ITEMS)("progress log\n");
      const reason = yield* failureOf({ command: "build", goal: "g", output }, jev.ask, {
        maxScoringRequests: ONE,
      });
      const calls = yield* jev.calls;

      expect([contains(reason, "max_tokens_exceeded"), calls]).toEqual([true, RETRIES]);
    }),
  ));

test("unscored tails stay when the request allowance runs out", () =>
  runTest(
    Effect.gen(function* tails() {
      const result = yield* trim(
        {
          command: "inventory",
          goal: "Find the release serial",
          output: withLine(TAIL_AT, "serial=unseen-release"),
        },
        scoringAll(NONE),
        { maxScoringRequests: NONE },
      );

      expect(contains(result.output, "serial=unseen-release")).toBe(true);
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-limits-test.module-lines */
const MODULE_LINES = linesOf(
  MODULES,
  (index) => `module ${String(index)} ${repeated("cache ", MODULE_WORDS)}`,
);
/** @hime5 cc-jev-pruner.hooks-output-limits-test.details */
const DETAILS = Arr.makeBy(MESSAGES, () => ({
  role: "user" as const,
  text: repeated("details ", MESSAGE_WORDS),
  toolUses: [],
}));

test("only the chunks its one allowed request scored are trimmed", () =>
  runTest(
    Effect.gen(function* single() {
      const jev = yield* counted(scoringAll(NONE));
      const result = yield* trim(
        { command: "build", goal: "", output: joined(MODULE_LINES), messages: DETAILS },
        jev.ask,
        { maxStateTokens: SMALL_STATE, maxScoringRequests: NONE },
      );
      const calls = yield* jev.calls;

      expect([
        calls,
        result.trimmed,
        contains(result.output, lineAt(MODULE_LINES, MODULES - NEXT_TO_LAST)),
      ]).toEqual([ONE, true, true]);
    }),
  ));

test("unscored content is not dropped to meet the output budget", () =>
  runTest(
    Effect.gen(function* unscored() {
      const output = joined(ITEM_LINES);
      const result = yield* trim({ command: "inventory", goal: "g", output }, scoringAll(KEEP), {
        maxScoringRequests: NONE,
        maxChars: BUDGET,
      });

      expect([result.output === output, result.trimmed]).toEqual([true, false]);
    }),
  ));
