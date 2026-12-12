import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.js";
import { reductionRatio } from "./compaction-apply.js";
import { collectToolCalls } from "./compaction-calls.js";
import { fitState } from "./compaction-state.js";
import { compact } from "./compaction.js";
import { FIT, fakeJev, message, transcript } from "./compaction.test.support.js";
import type { Seen } from "./compaction.test.support.js";
import { answersOf } from "./jev.js";
import { runTest } from "./output.test.support.js";
import { Array as Arr, Effect, Ref, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-run-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.ok */
const OK = 200;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.server-error */
const SERVER_ERROR = 500;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.keep */
const KEEP = 0.9;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.drop */
const DROP = 0.1;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.keep-all */
const KEEP_ALL = 0.95;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.half */
const HALF = 0.5;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.room */
const ROOM = 150;
/** @hime5 cc-jev-pruner.hooks-compaction-run-test.dropped */
const DROPPED = 3;

const questionsOf = (seen: readonly Seen[]): readonly string[] =>
  pipe(
    seen,
    Arr.flatMap((found) => found.questions),
    Arr.sortWith((id) => id, Str.Order),
  );

const callsKept = (name: string): number => {
  if (Str.startsWith("call_")(name)) {
    return KEEP;
  }
  return DROP;
};

test("every batch carries the full state and the answers merge", () =>
  runTest(
    Effect.gen(function* batched() {
      const seen = yield* Ref.make<readonly Seen[]>([]);
      const messages = transcript();
      const fitted = yield* fitState(messages, collectToolCalls(messages, ONE), {
        ...FIT,
        goal: "",
        preserveRecentMessages: ONE,
      });
      const output = yield* compact(messages, fakeJev(callsKept, seen), {
        preserveRecentMessages: ONE,
        maxRequestTokens: fitted.tokens + ROOM,
      });
      const requests = yield* Ref.get(seen);
      const states = new Set(
        pipe(
          requests,
          Arr.map((found) => jsonText(found.state)),
        ),
      );

      expect([
        output.stats.requests,
        requests.length > ONE,
        questionsOf(requests),
        states.size,
        pipe(
          output.decisions,
          Arr.map((decision) => decision.action),
        ),
        output.messages.length,
        reductionRatio(output.stats) > NONE,
      ]).toEqual([
        requests.length,
        true,
        ["call_t1", "call_t2", "call_t3", "result_t1", "result_t2", "result_t3"],
        ONE,
        ["drop_result", "drop_result", "drop_result"],
        messages.length,
        true,
      ]);
      expect(output.stats).toMatchObject({
        resultsDropped: DROPPED,
        kept: NONE,
        callsDropped: NONE,
        pinned: NONE,
      });
    }),
  ));

test("nothing is asked when no tool call is a candidate", () =>
  runTest(
    Effect.gen(function* noCandidates() {
      const seen = yield* Ref.make<readonly Seen[]>([]);
      const messages = [message("user", "hello"), message("assistant", "hi")];
      const output = yield* compact(
        messages,
        fakeJev(() => NONE, seen),
        {},
      );
      const requests = yield* Ref.get(seen);

      expect([requests.length, output.messages]).toEqual([NONE, messages]);
      expect(output.stats).toMatchObject({ requests: NONE, stateStage: "", calls: NONE });
    }),
  ));

test("the reduction is zero when Jev keeps everything", () =>
  runTest(
    Effect.gen(function* keepAll() {
      const seen = yield* Ref.make<readonly Seen[]>([]);
      const output = yield* compact(
        transcript(),
        fakeJev(() => KEEP_ALL, seen),
        { preserveRecentMessages: ONE },
      );

      expect([
        pipe(
          output.decisions,
          Arr.every((decision) => decision.action === "keep"),
        ),
        reductionRatio(output.stats),
      ]).toEqual([true, NONE]);
    }),
  ));

const broken = (): ReturnType<typeof answersOf> => Effect.succeed({ call_t1: { noul: HALF } });

test("incomplete answers fail the compaction", () =>
  runTest(
    Effect.gen(function* incomplete() {
      const failure = yield* Effect.flip(
        compact(transcript(), broken, { preserveRecentMessages: ONE }),
      );

      expect(Str.includes("Invalid Jev answer")(failure.reason)).toBe(true);
    }),
  ));

test("failed and malformed Jev responses are rejected", () =>
  runTest(
    Effect.gen(function* responses() {
      const failed = yield* Effect.flip(answersOf(SERVER_ERROR, false, "boom"));
      const notJson = yield* Effect.flip(answersOf(OK, true, "not json"));
      const empty = yield* Effect.flip(answersOf(OK, true, "{}"));
      const answers = yield* answersOf(OK, true, '{"answers":{}}');

      expect([
        Str.includes("500")(failed.reason),
        Str.includes("missing answers")(notJson.reason),
        Str.includes("missing answers")(empty.reason),
        answers,
      ]).toEqual([true, true, true, {}]);
    }),
  ));
