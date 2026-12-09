import { expect, test } from "claude-code/testing";

import { jsonParsed, jsonText } from "./backend.ts";
import { splitHistory } from "./bash-history-split.ts";
import type { ConversationMessage, OutputHistoryEntry } from "./bash-history.ts";
import {
  callOf,
  callResult,
  entryAt,
  message,
  NONE,
  ONE,
  resultOf,
  run,
  THREE,
  TWO,
} from "./history.test.support.ts";
import { estimateStateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-history-test.wide */
const WIDE = 25_000;
/** @hime5 cc-jev-pruner.hooks-bash-history-test.tight */
const TIGHT = 500;
/** @hime5 cc-jev-pruner.hooks-bash-history-test.reviews */
const REVIEWS = 100;
/** @hime5 cc-jev-pruner.hooks-bash-history-test.review-words */
const REVIEW_WORDS = 300;

const TRANSCRIPT: readonly ConversationMessage[] = [
  message("user", "Preserve artifact alpha even if the build is successful."),
  message("assistant", "Alpha is needed for deployment.", {
    toolUses: [
      {
        tool_use_id: "read-1",
        tool: "Read",
        input: { file_path: "artifacts.txt" },
        text: "EMBEDDED_OUTPUT",
        result: { content: "RAW_EMBEDDED_RESULT" },
      },
    ],
  }),
  message("user", "Also check the deployment manifest.", {
    toolResults: [
      {
        tool_use_id: "read-1",
        text: "RESULT_BODY",
        result: { content: "RAW_RESULT_BODY" },
        isError: true,
      },
    ],
  }),
  message("assistant", "", {
    toolUses: [{ tool_use_id: "bash-1", tool: "Bash", input: { command: "build" } }],
  }),
];

const outline = (entries: readonly OutputHistoryEntry[]): readonly unknown[] =>
  pipe(
    entries,
    Arr.map(({ index, role, text }) => ({ index, role, text })),
  );

/** @hime5 cc-jev-pruner.hooks-bash-history-test.expected-outline */
const EXPECTED_OUTLINE = pipe(
  TRANSCRIPT,
  Arr.map(({ role, text }, index) => ({ index, role, text })),
);

/** @hime5 cc-jev-pruner.hooks-bash-history-test.embedded */
const EMBEDDED = {
  text: "EMBEDDED_OUTPUT",
  data: { content: "RAW_EMBEDDED_RESULT" },
  isError: false,
};
/** @hime5 cc-jev-pruner.hooks-bash-history-test.returned */
const RETURNED = { text: "RESULT_BODY", data: { content: "RAW_RESULT_BODY" }, isError: true };

test("history keeps ordered text, full tool inputs and both result forms", () =>
  run(
    Effect.gen(function* ordered() {
      const segments = yield* splitHistory(TRANSCRIPT, WIDE);
      const history = Arr.flatten(segments);
      const second = entryAt(history, ONE);
      const call = pipe(
        callOf(second),
        Option.map(({ id, tool, input }) => ({ id, tool, input })),
      );

      expect([segments.length, outline(history), Option.getOrNull(call)]).toEqual([
        ONE,
        EXPECTED_OUTLINE,
        { id: "read-1", tool: "Read", input: '{"file_path":"artifacts.txt"}' },
      ]);

      const embeddedText = callResult(second);
      const returnedText = resultOf(entryAt(history, TWO));

      expect([
        Option.getOrNull(jsonParsed(embeddedText)),
        Option.getOrNull(jsonParsed(returnedText)),
        callResult(entryAt(history, THREE)),
      ]).toEqual([EMBEDDED, RETURNED, "pending"]);
    }),
  ));

test("identical results are sent once and orphan results stay", () =>
  run(
    Effect.gen(function* deduplicated() {
      const body = { text: "actual output", result: { exitCode: 1 }, isError: true };
      const messages = [
        message("assistant", "", {
          toolUses: [{ tool_use_id: "call", tool: "Bash", input: {}, ...body }],
        }),
        message("user", "", { toolResults: [{ tool_use_id: "call", ...body }] }),
        message("user", "", { toolResults: [{ tool_use_id: "orphan", text: "older output" }] }),
      ];
      const segments = yield* splitHistory(messages, WIDE);
      const history = Arr.flatten(segments);
      const third = resultOf(entryAt(history, TWO));

      expect([
        history.length,
        callResult(entryAt(history, NONE)),
        Str.split("actual output")(jsonText(history)).length,
        Str.includes("older output")(third),
      ]).toEqual([THREE, "see tool_results with this id", TWO, true]);
    }),
  ));

const REVIEWED: readonly ConversationMessage[] = [
  message("user", "Original constraint."),
  message("assistant", "Use stable rollback."),
  ...Arr.makeBy(REVIEWS, (index) =>
    message("user", `Review ${String(index)}: ${Str.repeat(REVIEW_WORDS)("detail ")}`),
  ),
  message("user", "Build now."),
];

const textOf = (entries: readonly OutputHistoryEntry[], index: number): string =>
  pipe(
    entries,
    Arr.filter((entry) => entry.index === index),
    Arr.map((entry) => entry.text),
    Arr.join(""),
  );

test("tight budgets keep every message whole across segments", () =>
  run(
    Effect.gen(function* tight() {
      const segments = yield* splitHistory(REVIEWED, TIGHT);
      const fragments = Arr.flatten(segments);
      const fits = pipe(
        segments,
        Arr.every((segment) => estimateStateTokens(jsonText(segment)) <= TIGHT),
      );
      const whole = pipe(
        REVIEWED,
        Arr.every((original, index) => textOf(fragments, index) === original.text),
      );

      expect([segments.length > ONE, fits, whole]).toEqual([true, true, true]);
    }),
  ));

test("a budget too small even for fragment metadata fails", () =>
  run(
    Effect.gen(function* tooSmall() {
      const failure = yield* Effect.flip(splitHistory([message("user", "Keep alpha.")], ONE));

      expect(Str.includes("cannot fit")(failure.reason)).toBe(true);
    }),
  ));
