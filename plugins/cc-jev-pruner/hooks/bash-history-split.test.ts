import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import { splitHistory } from "./bash-history-split.ts";
import type { FragmentTooLarge } from "./bash-history-split.ts";
import { historyEntries } from "./bash-history.ts";
import type { ConversationMessage, OutputHistoryEntry, PartField } from "./bash-history.ts";
import { foldLeft } from "./fold.ts";
import {
  callInput,
  callResult,
  entryAt,
  message,
  NONE,
  ONE,
  resultOf,
  run,
  TWO,
} from "./history.test.support.ts";
import { estimateStateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-history-split-test.small-segment */
const SMALL_SEGMENT = 300;
/** @hime5 cc-jev-pruner.hooks-bash-history-split-test.large-segment */
const LARGE_SEGMENT = 1800;
/** @hime5 cc-jev-pruner.hooks-bash-history-split-test.text-repeats */
const TEXT_REPEATS = 700;
/** @hime5 cc-jev-pruner.hooks-bash-history-split-test.high-surrogate-at-end */
const HIGH_SURROGATE_AT_END = /[\uD800-\uDBFF]$/u;

/** @hime5 cc-jev-pruner.hooks-bash-history-split-test.long-text */
const LONG_TEXT = Str.repeat(TEXT_REPEATS)('unicode 😀 \\ " 1234567890\n');

const OVERSIZED: readonly ConversationMessage[] = [
  message("assistant", LONG_TEXT, {
    toolUses: [
      {
        tool_use_id: "edit",
        tool: "Edit",
        input: { new_string: LONG_TEXT },
        text: LONG_TEXT,
        result: { value: LONG_TEXT },
      },
    ],
  }),
  message("user", "", {
    toolResults: [{ tool_use_id: "orphan", text: LONG_TEXT, result: { value: LONG_TEXT } }],
  }),
];

const valueOf = (entry: OutputHistoryEntry, field: PartField): string => {
  const found = Option.liftPredicate(entry, (value) => value.index >= NONE);
  const values: Readonly<Record<PartField, string>> = {
    text: entry.text,
    "tool_calls.input": callInput(found),
    "tool_calls.result": callResult(found),
    "tool_results.result": resultOf(found),
  };
  return values[field];
};

/** @hime5 cc-jev-pruner.hooks-bash-history-split-test.joined */
interface Joined {
  readonly text: string;
  readonly intact: boolean;
}

const fieldOf = (entry: OutputHistoryEntry): string =>
  pipe(
    Option.fromUndefinedOr(entry.part),
    Option.map((part) => part.field),
    Option.getOrElse(() => ""),
  );

const offsetOf = (entry: OutputHistoryEntry): number =>
  Option.fromUndefinedOr(entry.part).pipe(
    Option.map((part) => part.offset),
    Option.getOrElse(() => NONE),
  );

const joinedField = (
  fragments: readonly OutputHistoryEntry[],
  index: number,
  field: PartField,
): Joined => {
  const parts = pipe(
    fragments,
    Arr.filter((entry) => entry.index === index && fieldOf(entry) === field),
  );
  const initial: Joined = { text: "", intact: true };
  return foldLeft(parts, initial, (joined, entry) => {
    const value = valueOf(entry, field);
    const atOffset = offsetOf(entry) === Str.length(joined.text);
    return {
      text: `${joined.text}${value}`,
      intact: joined.intact && atOffset && !HIGH_SURROGATE_AT_END.test(value),
    };
  });
};

const losslessAt = (budget: number): Effect.Effect<readonly boolean[], FragmentTooLarge> =>
  Effect.gen(function* lossless() {
    const source = historyEntries(OVERSIZED);
    const segments = yield* splitHistory(OVERSIZED, budget);
    const fragments = Arr.flatten(segments);
    const first = entryAt(source, NONE);
    const parts = [
      joinedField(fragments, NONE, "text"),
      joinedField(fragments, NONE, "tool_calls.input"),
      joinedField(fragments, NONE, "tool_calls.result"),
      joinedField(fragments, ONE, "tool_results.result"),
    ];
    const expected = [
      LONG_TEXT,
      callInput(first),
      callResult(first),
      resultOf(entryAt(source, ONE)),
    ];
    const texts = pipe(
      parts,
      Arr.map((part) => part.text),
    );
    return [
      segments.length > TWO,
      pipe(
        segments,
        Arr.every((segment) => estimateStateTokens(jsonText(segment)) <= budget),
      ),
      pipe(
        parts,
        Arr.every((part) => part.intact),
      ),
      jsonText(texts) === jsonText(expected),
    ];
  });

test("oversized text, inputs and results split without loss", () =>
  run(
    Effect.gen(function* oversized() {
      const results = yield* Effect.all([losslessAt(SMALL_SEGMENT), losslessAt(LARGE_SEGMENT)], {
        concurrency: 1,
      });

      expect(results).toEqual([
        [true, true, true, true],
        [true, true, true, true],
      ]);
    }),
  ));
