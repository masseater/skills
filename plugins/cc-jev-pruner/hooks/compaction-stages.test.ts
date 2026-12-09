import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import { collectToolCalls } from "./compaction-calls.ts";
import { fitState } from "./compaction-state.ts";
import type { HistoryTooLarge } from "./compaction-state.ts";
import type { FittedState, HistoryEntry, Message } from "./compaction-types.ts";
import { call, FIT, message, result } from "./compaction.test.support.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.three */
const THREE = 3;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.four */
const FOUR = 4;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.content-chars */
const CONTENT_CHARS = 5000;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.tight */
const TIGHT = 300;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.input-limit */
const INPUT_LIMIT = 200;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.calls */
const CALLS = 40;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.last-call */
const LAST_CALL = 39;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.compacted */
const COMPACTED = 0.8;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.merged */
const MERGED = 0.45;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.lorem-words */
const LOREM_WORDS = 300;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.abridged */
const ABRIDGED = 1800;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.collapsed */
const COLLAPSED = 420;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.too-long */
const TOO_LONG = 2000;
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.no-room */
const NO_ROOM = 50;

const run = <Value, Failure>(effect: Effect.Effect<Value, Failure>): Promise<Value> =>
  Effect.runPromise(effect);

const entryAt = (history: readonly HistoryEntry[], index: number): Option.Option<HistoryEntry> =>
  pipe(history, Arr.get(index));

const textAt = (history: readonly HistoryEntry[], index: number): string =>
  pipe(
    entryAt(history, index),
    Option.map((entry) => entry.text),
    Option.getOrElse(() => ""),
  );

const callsAt = (history: readonly HistoryEntry[], index: number): readonly unknown[] =>
  pipe(
    entryAt(history, index),
    Option.map((entry): readonly unknown[] => entry.tool_calls ?? []),
    Option.getOrElse((): readonly unknown[] => []),
  );

/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.with-input */
const WithInput = Schema.Struct({ input: Schema.String });
const decodeInput = Schema.decodeUnknownOption(WithInput);

const inputOf = (value: unknown): string =>
  pipe(
    decodeInput(value),
    Option.map((found) => found.input),
    Option.getOrElse(() => ""),
  );

test("tool inputs are cut before message text", () =>
  run(
    Effect.gen(function* inputs() {
      const messages = [
        message("user", "start"),
        call("w", {
          tool: "Write",
          input: { file_path: "x.ts", content: Str.repeat(CONTENT_CHARS)("x") },
          text: "ok",
        }),
        result("w", "ok"),
        message("assistant", "written"),
      ];
      const fitted = yield* fitState(messages, collectToolCalls(messages, NONE), {
        ...FIT,
        maxStateTokens: TIGHT,
      });
      const input = pipe(
        Arr.head(callsAt(fitted.state.history, ONE)),
        Option.map((found) => inputOf(found)),
        Option.getOrElse(() => ""),
      );

      expect([
        fitted.stage,
        fitted.tokens <= TIGHT,
        textAt(fitted.state.history, NONE),
        Str.isNonEmpty(input) && Str.length(input) <= INPUT_LIMIT,
      ]).toEqual(["inputs<=200", true, "start", true]);
    }),
  ));

const MANY: readonly Message[] = [
  message("user", "start"),
  ...Arr.flatMap(
    Arr.makeBy(CALLS, (index) => index),
    (index) => [
      call(`c${String(index)}`, {
        tool: "Read",
        input: { file_path: `/repo/src/module-${String(index)}.ts` },
        text: "x",
      }),
      result(`c${String(index)}`, "x"),
    ],
  ),
  message("assistant", "done"),
];

/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.many-calls */
const MANY_CALLS = collectToolCalls(MANY, ONE);
/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.many-options */
const MANY_OPTIONS = { ...FIT, preserveRecentMessages: ONE };

const fitWithin = (maxStateTokens: number): Effect.Effect<FittedState, HistoryTooLarge> =>
  fitState(MANY, MANY_CALLS, { ...MANY_OPTIONS, maxStateTokens });

test("old tool calls shrink to one line each, then merge", () =>
  run(
    Effect.gen(function* oldCalls() {
      const full = yield* fitState(MANY, MANY_CALLS, MANY_OPTIONS);
      const [compactLimit, mergeLimit] = [
        Math.floor(full.tokens * COMPACTED),
        Math.floor(full.tokens * MERGED),
      ];
      const [compacted, merged] = yield* Effect.all(
        [fitWithin(compactLimit), fitWithin(mergeLimit)],
        {
          concurrency: 1,
        },
      );
      const mergedCalls = callsAt(merged.state.history, ONE);
      const firstCompacted = Option.getOrNull(Arr.head(callsAt(compacted.state.history, ONE)));
      const lastText = textAt(compacted.state.history, compacted.state.history.length - ONE);
      const lastMerged = String(Option.getOrNull(Arr.get(mergedCalls, LAST_CALL)));

      expect([
        compacted.stage,
        compacted.tokens <= compactLimit,
        compacted.tokens >= estimateTokens(jsonText(compacted.state)),
        firstCompacted,
        lastText,
      ]).toEqual([
        "old calls compacted",
        true,
        true,
        "t1 Read file_path=/repo/src/module-0.ts → ok 1ch",
        "done",
      ]);
      expect([
        merged.stage,
        merged.tokens <= mergeLimit,
        merged.state.history.length,
        mergedCalls.length,
        Str.startsWith("t40 Read ")(lastMerged),
        textAt(merged.state.history, NONE),
        textAt(merged.state.history, TWO),
      ]).toEqual(["old calls merged", true, THREE, CALLS, true, "start", "done"]);
    }),
  ));

const long = (index: number): string =>
  `${String(index)} ${Str.repeat(LOREM_WORDS)("lorem ipsum ")}`;

/** @hime5 cc-jev-pruner.hooks-compaction-stages-test.long-messages */
const LONG_MESSAGES = [
  message("user", long(NONE)),
  message("assistant", long(ONE)),
  message("user", long(TWO)),
  message("assistant", long(THREE)),
  message("user", "latest"),
];

test("long texts are abridged oldest first and old messages collapse last", () =>
  run(
    Effect.gen(function* abridged() {
      const options = { ...FIT, preserveRecentMessages: ONE };
      const shortened = yield* fitState(LONG_MESSAGES, [], {
        ...options,
        maxStateTokens: ABRIDGED,
      });
      const collapsed = yield* fitState(LONG_MESSAGES, [], {
        ...options,
        maxStateTokens: COLLAPSED,
      });

      expect([
        shortened.stage,
        shortened.tokens <= ABRIDGED,
        Str.includes("chars omitted")(textAt(shortened.state.history, ONE)),
        textAt(shortened.state.history, NONE),
        textAt(shortened.state.history, FOUR),
      ]).toEqual(["texts abridged", true, true, long(NONE), "latest"]);
      expect([
        collapsed.stage,
        collapsed.tokens <= COLLAPSED,
        /^\[… \d+ chars omitted …\]$/u.test(textAt(collapsed.state.history, ONE)),
        Str.includes("lorem")(textAt(collapsed.state.history, NONE)),
        textAt(collapsed.state.history, FOUR),
      ]).toEqual(["old messages collapsed", true, true, true, "latest"]);
    }),
  ));

test("a history that cannot fit fails", () =>
  run(
    Effect.gen(function* tooLarge() {
      const messages = [message("user", Str.repeat(TOO_LONG)("a")), message("assistant", "b")];
      const failure = yield* Effect.flip(
        fitState(messages, [], { ...FIT, maxStateTokens: NO_ROOM }),
      );

      expect(Str.includes("too large")(failure.reason)).toBe(true);
    }),
  ));
