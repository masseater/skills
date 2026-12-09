import type { SessionMessage } from "claude-code";
import { expect, test } from "claude-code/testing";

import { applyDecisions } from "./compaction-apply.ts";
import { collectToolCalls } from "./compaction-calls.ts";
import { decideCall } from "./compaction-options.ts";
import { decisionLog, decisionLogLines, summarize } from "./compaction-report.ts";
import {
  DECIDED,
  HIGH,
  LOW,
  TRANSCRIPT,
  call,
  handles,
  result,
  scoredBy,
  secondKept,
} from "./compaction-session.test.support.ts";
import { toSessionMessages } from "./compaction-session.ts";
import { runTest } from "./output.test.support.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-report-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.three */
const THREE = 3;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.four */
const FOUR = 4;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.threshold */
const THRESHOLD = 0.5;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.head */
const HEAD = 300;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.long */
const LONG = 2000;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.short */
const SHORT = 100;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.log-limit */
const LOG_LIMIT = 4096;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.narrow */
const NARROW = 60;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.summary */
const SUMMARY =
  /^\d+% reduction; 1 kept, 1 call_dropped; state ~\d+ tokens \(full\) in 1 request\(s\)$/u;
/** @hime5 cc-jev-pruner.hooks-compaction-report-test.truncated */
const TRUNCATED = new RegExp(
  `^${Str.repeat(HEAD)("x")}\\n\\[fast-jev-compaction truncated 1700 chars`,
  "u",
);

test("the report summarizes the reduction and splits the decision log", () =>
  runTest(
    Effect.gen(function* reported() {
      const kept = yield* scoredBy(secondKept);
      const dropped = yield* scoredBy(() => LOW);

      expect([
        SUMMARY.test(summarize(kept)),
        decisionLog(kept),
        decisionLogLines(kept, LOG_LIMIT),
        decisionLogLines(dropped, NARROW),
        decisionLogLines({ ...dropped, decisions: [] }, LOG_LIMIT),
      ]).toEqual([
        true,
        ["t1:Read:drop_call/call=0.10/result=0.10", "t2:Bash:keep/call=0.90/result=0.90"],
        [DECIDED],
        [
          "decisions (1/2): t1:Read:drop_call/call=0.10/result=0.10",
          "decisions (2/2): t2:Bash:drop_call/call=0.10/result=0.10",
        ],
        ["decisions: (none)"],
      ]);
    }),
  ));

const replaced =
  (text: string) =>
  (found: SessionMessage, index: number): SessionMessage => {
    if (index === ONE) {
      return call("tool-1", { tool: "Read", input: { file_path: "src/a.ts" }, text });
    }
    if (index === TWO) {
      return result("tool-1", text);
    }
    return found;
  };

const withTexts = (text: string): readonly SessionMessage[] =>
  pipe(TRANSCRIPT, Arr.map(replaced(text)));

const decidedAt = (
  calls: ReturnType<typeof collectToolCalls>,
  index: number,
  keepResult: number,
): Option.Option<ReturnType<typeof decideCall>> =>
  pipe(
    Arr.get(calls, index),
    Option.map((found) => decideCall(found, { keepCall: HIGH, keepResult }, THRESHOLD)),
  );

const mapped = (messages: readonly SessionMessage[]): readonly SessionMessage[] => {
  const calls = collectToolCalls(messages, NONE);
  const decisions = Arr.getSomes([decidedAt(calls, NONE, LOW), decidedAt(calls, ONE, HIGH)]);
  const applied = applyDecisions(messages, { decisions, calls, headChars: HEAD });
  return toSessionMessages(messages, applied);
};

const sameAt = (
  left: readonly SessionMessage[],
  right: readonly SessionMessage[],
  index: number,
): boolean => Option.getOrNull(Arr.get(left, index)) === Option.getOrNull(Arr.get(right, index));

const firstResult = (messages: readonly SessionMessage[]): unknown =>
  pipe(
    Arr.get(messages, TWO),
    Option.flatMap((found) => Arr.head(found.toolResults ?? [])),
    Option.getOrNull,
  );

const resultText = (messages: readonly SessionMessage[]): string =>
  pipe(
    Arr.get(messages, TWO),
    Option.flatMap((found) => Arr.head(found.toolResults ?? [])),
    Option.map((found) => found.text),
    Option.getOrElse(() => ""),
  );

test("untouched messages stay the engine objects and rebuilt ones lose their handle", () => {
  const long = withTexts(Str.repeat(LONG)("x"));
  const out = mapped(long);

  expect([
    out.length,
    sameAt(out, long, NONE),
    handles(out),
    sameAt(out, long, THREE),
    sameAt(out, long, FOUR),
    TRUNCATED.test(resultText(out)),
  ]).toEqual([
    long.length,
    true,
    ["h-0", "", "", "h-tool-2", "r-tool-2", "h-5", "h-6"],
    true,
    true,
    true,
  ]);
  expect(firstResult(out)).toMatchObject({ tool_use_id: "tool-1", isError: false });
});

test("short dropped results keep the engine objects and their handles", () => {
  const short = withTexts(Str.repeat(SHORT)("y"));
  const kept = mapped(short);

  expect([sameAt(kept, short, ONE), sameAt(kept, short, TWO)]).toEqual([true, true]);
});
