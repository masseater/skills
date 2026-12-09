import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import { collectToolCalls } from "./compaction-calls.ts";
import { resolveOptions } from "./compaction-options.ts";
import { fitState } from "./compaction-state.ts";
import type { HistoryEntry } from "./compaction-types.ts";
import { call, FILE_A, FIT, message, transcript } from "./compaction.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.three */
const THREE = 3;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.four */
const FOUR = 4;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.nan-preserve */
const NAN_PRESERVE = 2.7;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.negative-head */
const NEGATIVE_HEAD = -1.2;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.threshold */
const THRESHOLD = 0.5;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.preserve */
const PRESERVE = 6;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.state-tokens */
const STATE_TOKENS = 15_000;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.request-tokens */
const REQUEST_TOKENS = 30_000;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.head-chars */
const HEAD_CHARS = 300;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.word-tokens */
const WORD_TOKENS = 2;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.long-word-tokens */
const LONG_WORD_TOKENS = 4;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.digit-tokens */
const DIGIT_TOKENS = 4;
/** @hime5 cc-jev-pruner.hooks-compaction-fit-test.chars-per-token */
const CHARS_PER_TOKEN = 3;

const run = <Value, Failure>(effect: Effect.Effect<Value, Failure>): Promise<Value> =>
  Effect.runPromise(effect);

test("options fill in defaults and ignore non-finite values", () => {
  expect(resolveOptions({})).toMatchObject({
    keepThreshold: THRESHOLD,
    preserveRecentMessages: PRESERVE,
    maxStateTokens: STATE_TOKENS,
    maxRequestTokens: REQUEST_TOKENS,
    truncateHeadChars: HEAD_CHARS,
  });
  expect(
    resolveOptions({
      keepThreshold: Number.NaN,
      preserveRecentMessages: NAN_PRESERVE,
      truncateHeadChars: NEGATIVE_HEAD,
    }),
  ).toMatchObject({
    keepThreshold: THRESHOLD,
    preserveRecentMessages: TWO,
    truncateHeadChars: NONE,
  });
});

test("the token estimate charges words, digits and symbols and does not undercount JSON", () => {
  const json = jsonText({ file_path: "/Users/x/src/a.ts", old_string: "a = 1;", count: 42 });

  expect([
    estimateTokens(""),
    estimateTokens("hello world"),
    estimateTokens("internationalization"),
    estimateTokens("12345678"),
    estimateTokens(json) >= Math.ceil(Str.length(json) / CHARS_PER_TOKEN),
  ]).toEqual([NONE, WORD_TOKENS, LONG_WORD_TOKENS, DIGIT_TOKENS, true]);
});

test("each tool call pairs with its result and recent ones are pinned", () => {
  const calls = collectToolCalls(transcript(), THREE);

  expect(
    pipe(
      calls,
      Arr.map((found) => [found.id, found.tool, found.callIndex, found.resultIndex, found.pinned]),
    ),
  ).toEqual([
    ["t1", "Read", ONE, TWO, false],
    ["t2", "Read", FOUR, FOUR + ONE, false],
    ["t3", "Bash", PRESERVE, PRESERVE + ONE, true],
  ]);
  expect([
    Option.map(Arr.get(calls, TWO), (found) => found.isError),
    Option.map(Arr.head(calls), (found) => found.resultChars),
  ]).toEqual([Option.some(true), Option.some(Str.length(FILE_A))]);
});

test("calls without a result are ignored", () => {
  expect(
    collectToolCalls(
      [message("user", "hi"), call("x", { tool: "Read", input: {}, text: "" })],
      NONE,
    ),
  ).toEqual([]);
});

const entryAt = (history: readonly HistoryEntry[], index: number): Option.Option<HistoryEntry> =>
  pipe(history, Arr.get(index));

const firstCallOf = (entry: Option.Option<HistoryEntry>): Option.Option<unknown> =>
  pipe(
    entry,
    Option.flatMap((found) => Arr.head<unknown>(found.tool_calls ?? [])),
  );

const callResultOf = (entry: Option.Option<HistoryEntry>): string =>
  pipe(
    firstCallOf(entry),
    Option.filter((found) => Predicate.isObject(found)),
    Option.map((found) => jsonText(found)),
    Option.getOrElse(() => ""),
  );

const notesOf = (history: readonly HistoryEntry[]): readonly unknown[] => {
  const firstCall = firstCallOf(entryAt(history, ONE));
  const failedCall = callResultOf(entryAt(history, FOUR));
  return [Option.getOrNull(firstCall), Str.includes('"result":"error, ')(failedCall)];
};

test("the whole history is sent with tool results replaced by a note", () =>
  run(
    Effect.gen(function* full() {
      const messages = transcript();
      const fitted = yield* fitState(messages, collectToolCalls(messages, NONE), FIT);
      const json = jsonText(fitted.state);
      const { history } = fitted.state;

      expect([
        fitted.stage,
        Str.includes("export const a = 1;")(json),
        Str.includes("Never edit anything under src/generated")(json),
        Str.includes("go ahead")(json),
        pipe(
          history,
          Arr.map((entry) => entry.index),
        ),
      ]).toEqual([
        "full",
        false,
        true,
        true,
        [NONE, ONE, THREE, FOUR, PRESERVE, PRESERVE + TWO, PRESERVE + THREE],
      ]);
      expect(notesOf(history)).toMatchObject([
        { id: "t1", tool: "Read", result: `ok, ${String(Str.length(FILE_A))} chars (omitted)` },
        true,
      ]);
    }),
  ));

test("the goal defaults to the latest user prompts", () =>
  run(
    Effect.gen(function* goal() {
      const fitted = yield* fitState(transcript(), [], { ...FIT, goal: "" });

      expect([
        Str.includes("Fix the failing test")(fitted.state.goal),
        Str.includes("go ahead")(fitted.state.goal),
      ]).toEqual([true, true]);
    }),
  ));
