import { expect, test } from "claude-code/testing";

import { applyDecisions } from "./compaction-apply.ts";
import { collectToolCalls } from "./compaction-calls.ts";
import { batchCalls, decideCall } from "./compaction-options.ts";
import type { CallAnswer, CallDecision } from "./compaction-options.ts";
import type { Message, ToolCall } from "./compaction-types.ts";
import { call, result, transcript } from "./compaction.test.support.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

const NONE = 0;
const ONE = 1;
const TWO = 2;
const THREE = 3;
const FOUR = 4;
const FIVE = 5;
const CALLS = 10;
const RESULT_CHARS = 100;
const REQUEST_TOKENS = 30_000;
const ROOMY_STATE = 1000;
const CROWDED_STATE = 29_600;
const FULL_STATE = 29_990;
const THRESHOLD = 0.5;
const HIGH = 0.9;
const MEDIUM = 0.7;
const LOW = 0.2;
const LOWER = 0.1;
const HEAD = 300;
const SMALL_HEAD = 50;
const LONG = 2000;
const SHORT = 100;

const run = <Value, Failure>(effect: Effect.Effect<Value, Failure>): Promise<Value> =>
  Effect.runPromise(effect);

const CALL_LIST: readonly ToolCall[] = Arr.makeBy(CALLS, (index) => ({
  id: `t${String(index + ONE)}`,
  tool_use_id: `tool-${String(index + ONE)}`,
  tool: "Read",
  input: {},
  callIndex: index * TWO + ONE,
  resultIndex: index * TWO + TWO,
  resultChars: RESULT_CHARS,
  isError: false,
  pinned: false,
}));

const ids = (calls: readonly ToolCall[]): readonly string[] =>
  pipe(
    calls,
    Arr.map((found) => found.id),
  );

test("all questions go in one request when they fit", () =>
  run(
    Effect.gen(function* oneRequest() {
      const batches = yield* batchCalls(CALL_LIST, ROOMY_STATE, REQUEST_TOKENS);

      expect(batches.length).toBe(ONE);
    }),
  ));

test("questions split across requests when the state leaves little room", () =>
  run(
    Effect.gen(function* split() {
      const batches = yield* batchCalls(CALL_LIST, CROWDED_STATE, REQUEST_TOKENS);

      expect([batches.length > ONE, ids(Arr.flatten(batches))]).toEqual([true, ids(CALL_LIST)]);
    }),
  ));

test("batching fails when one question cannot fit", () =>
  run(
    Effect.gen(function* noRoom() {
      const failure = yield* Effect.flip(batchCalls(CALL_LIST, FULL_STATE, REQUEST_TOKENS));

      expect(Str.includes("no room")(failure.reason)).toBe(true);
    }),
  ));

const UNPINNED = { id: "t1", tool: "Read", pinned: false };

test("the keep probabilities decide to keep, drop the result or drop the call", () => {
  expect([
    decideCall(UNPINNED, { keepCall: HIGH, keepResult: MEDIUM }, THRESHOLD).action,
    decideCall(UNPINNED, { keepCall: HIGH, keepResult: LOW }, THRESHOLD).action,
    decideCall(UNPINNED, { keepCall: LOWER, keepResult: LOW }, THRESHOLD).action,
  ]).toEqual(["keep", "drop_result", "drop_call"]);
  expect(
    decideCall({ ...UNPINNED, pinned: true }, { keepCall: NONE, keepResult: NONE }, THRESHOLD),
  ).toMatchObject({
    action: "keep",
    reason: "pinned",
  });
});

const withSecondRead = (text: string): readonly Message[] => {
  const read = call("tool-2", { tool: "Read", input: { file_path: "src/b.ts" }, text });
  const returned = result("tool-2", text);
  return pipe(
    transcript(),
    Arr.replace(FOUR, read),
    Option.flatMap(Arr.replace(FIVE, returned)),
    Option.getOrElse(transcript),
  );
};

const labelOf = (found: Message): string => {
  const used = pipe(
    Arr.head(found.toolUses),
    Option.map((tool) => tool.tool_use_id),
  );
  const returned = pipe(
    Arr.head(found.toolResults ?? []),
    Option.map((tool) => tool.tool_use_id),
  );
  return (
    found.text ||
    pipe(
      used,
      Option.orElse(() => returned),
      Option.getOrElse(() => ""),
    )
  );
};

const callText = (found: Option.Option<Message>): string =>
  pipe(
    found,
    Option.flatMap((value) => Arr.head(value.toolUses)),
    Option.flatMap((tool) => Option.fromUndefinedOr(tool.text)),
    Option.getOrElse(() => ""),
  );

const resultText = (found: Option.Option<Message>): string =>
  pipe(
    found,
    Option.flatMap((value) => Arr.head(value.toolResults ?? [])),
    Option.map((tool) => tool.text),
    Option.getOrElse(() => ""),
  );

const itemAt = (messages: readonly Message[], index: number): Option.Option<Message> =>
  pipe(messages, Arr.get(index));

const messageAt = (messages: readonly Message[], index: number): Message | null =>
  Option.getOrNull(itemAt(messages, index));

interface Decided {
  readonly calls: readonly ToolCall[];
  readonly decisions: readonly CallDecision[];
}

const decideAt = (
  calls: readonly ToolCall[],
  index: number,
  answer: CallAnswer,
): Option.Option<CallDecision> =>
  pipe(
    calls,
    Arr.get(index),
    Option.map((found) => decideCall(found, answer, THRESHOLD)),
  );

const decisionsFor = (messages: readonly Message[]): Decided => {
  const calls = collectToolCalls(messages, NONE);
  const decisions = Arr.getSomes([
    decideAt(calls, NONE, { keepCall: LOWER, keepResult: LOWER }),
    decideAt(calls, ONE, { keepCall: HIGH, keepResult: LOWER }),
    decideAt(calls, TWO, { keepCall: HIGH, keepResult: HIGH }),
  ]);
  return { calls, decisions };
};

const TRUNCATED = new RegExp(
  `^${Str.repeat(HEAD)("x")}\\n\\[fast-jev-compaction truncated 1700 chars`,
  "u",
);

test("dropped calls are removed and dropped results truncated", () => {
  const messages = withSecondRead(Str.repeat(LONG)("x"));
  const { calls, decisions } = decisionsFor(messages);
  const kept = applyDecisions(messages, { decisions, calls, headChars: HEAD });
  const at = (index: number): Option.Option<Message> => itemAt(kept, index);

  expect(
    pipe(
      kept,
      Arr.map((found) => labelOf(found)),
    ),
  ).toEqual([
    "Never edit anything under src/generated. Fix the failing test.",
    "a.ts looks fine; checking b.ts",
    "tool-2",
    "tool-2",
    "tool-3",
    "tool-3",
    "The failure is in b.test.ts; fixing now.",
    "go ahead",
  ]);

  const truncatedCall = callText(at(TWO));
  const truncatedResult = resultText(at(THREE));
  const failure = resultText(at(FIVE));

  expect([
    messageAt(kept, NONE) === messageAt(messages, NONE),
    TRUNCATED.test(truncatedCall),
    TRUNCATED.test(truncatedResult),
    messageAt(kept, FOUR) === messageAt(messages, FOUR + TWO),
    Str.includes("expected 2 to be 3")(failure),
  ]).toEqual([true, true, true, true, true]);
});

test("short dropped results stay as they are", () => {
  const messages = withSecondRead(Str.repeat(SHORT)("y"));
  const { calls, decisions } = decisionsFor(messages);
  const kept = applyDecisions(messages, { decisions, calls, headChars: HEAD });

  expect([
    messageAt(kept, TWO) === messageAt(messages, FOUR),
    messageAt(kept, THREE) === messageAt(messages, FIVE),
  ]).toEqual([true, true]);
});

const note = (chars: number): string =>
  `[fast-jev-compaction truncated ${String(chars)} chars of this tool result; re-run the tool if needed]`;

test("the truncation head follows truncateHeadChars, including zero", () => {
  const messages = transcript();
  const calls = collectToolCalls(messages, NONE);
  const decisions = Arr.getSomes([decideAt(calls, NONE, { keepCall: HIGH, keepResult: LOWER })]);
  const original = resultText(itemAt(messages, TWO));
  const total = Str.length(original);
  const kept = applyDecisions(messages, { decisions, calls, headChars: SMALL_HEAD });
  const noHead = applyDecisions(messages, { decisions, calls, headChars: NONE });

  expect([
    resultText(itemAt(kept, TWO)),
    callText(itemAt(kept, ONE)) === resultText(itemAt(kept, TWO)),
    resultText(itemAt(noHead, TWO)),
  ]).toEqual([
    `${Str.slice(NONE, SMALL_HEAD)(original)}\n${note(total - SMALL_HEAD)}`,
    true,
    note(total),
  ]);
});
