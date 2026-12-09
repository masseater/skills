import { expect, test } from "claude-code/testing";

import type { ConversationMessage } from "./bash-history.ts";
import { choose } from "./choose.ts";
import { historyTextOf, message, OUTPUT } from "./history.test.support.ts";
import { JevFailed } from "./jev.ts";
import type { Ask } from "./jev.ts";
import {
  answersFor,
  contains,
  counted,
  failureOf,
  NONE,
  ONE,
  OVERFLOW,
  repeated,
  runTest,
  scoringAll,
  stateTokensOf,
  trim,
} from "./output.test.support.ts";
import { Array as Arr, Effect, Ref, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.state-tokens */
const STATE_TOKENS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.sessions */
const SESSIONS = 20;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.session-words */
const SESSION_WORDS = 300;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.second-call */
const SECOND_CALL = 2;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.tool-words */
const TOOL_WORDS = 5000;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.retry-state */
const RETRY_STATE = 12_000;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.retried-state */
const RETRIED_STATE = 6000;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.goal-chars */
const GOAL_CHARS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.no-room */
const NO_ROOM = 100;

const incompleteOnSecond =
  (calls: Ref.Ref<number>): Ask =>
  (_state, questions) =>
    calls.pipe(
      Ref.updateAndGet((count) => count + ONE),
      Effect.map((count) =>
        choose(
          count === SECOND_CALL,
          {},
          answersFor(questions, () => NONE),
        ),
      ),
    );

/** @hime5 cc-jev-pruner.hooks-output-history-retry-test.sessions-of */
const SESSIONS_OF = Arr.makeBy(SESSIONS, (index) =>
  message("user", `${String(index)} ${repeated("details ", SESSION_WORDS)}`),
);

test("an incomplete answer for one history segment fails the trim", () =>
  runTest(
    Effect.gen(function* incomplete() {
      const calls = yield* Ref.make(NONE);
      const reason = yield* failureOf(
        { command: "build", goal: "", output: OUTPUT, messages: SESSIONS_OF },
        incompleteOnSecond(calls),
        { maxStateTokens: STATE_TOKENS },
      );
      const made = yield* Ref.get(calls);

      expect([contains(reason, "Invalid Jev answer"), made > SECOND_CALL]).toEqual([true, true]);
    }),
  ));

const overflowFirst =
  (calls: Ref.Ref<number>, states: Ref.Ref<readonly object[]>): Ask =>
  (state, questions) =>
    calls.pipe(
      Ref.updateAndGet((count) => count + ONE),
      Effect.flatMap((count) => {
        if (count === ONE) {
          return Effect.fail(JevFailed.make({ reason: OVERFLOW }));
        }
        return Ref.update(states, (seen) => [...seen, state]).pipe(
          Effect.as(answersFor(questions, () => NONE)),
        );
      }),
    );

const RETRYING: readonly ConversationMessage[] = [
  message("user", "First requirement."),
  message("user", "", {
    toolResults: [{ tool_use_id: "read", text: repeated("tool value ", TOOL_WORDS) }],
  }),
  message("assistant", "Last decision."),
];

test("a context overflow retries with a smaller state and the newest history", () =>
  runTest(
    Effect.gen(function* retried() {
      const calls = yield* Ref.make(NONE);
      const states = yield* Ref.make<readonly object[]>([]);
      const result = yield* trim(
        { command: "build", goal: "", output: OUTPUT, messages: RETRYING },
        overflowFirst(calls, states),
        { maxStateTokens: RETRY_STATE },
      );
      const sent = yield* Ref.get(states);
      const histories = pipe(
        sent,
        Arr.filter((state) => stateTokensOf(state) <= RETRIED_STATE),
        Arr.map((state) => historyTextOf(state)),
        Arr.dedupe,
      );

      expect([
        histories.length,
        contains(Arr.join(histories, ""), "Last decision."),
        result.trimmed,
      ]).toEqual([ONE, true, true]);
    }),
  ));

test("output stays whole when the fixed state fields cannot fit", () =>
  runTest(
    Effect.gen(function* noRoom() {
      const jev = yield* counted(scoringAll(NONE));
      const result = yield* trim(
        { command: "build", goal: repeated("x", GOAL_CHARS), output: OUTPUT },
        jev.ask,
        {
          maxStateTokens: NO_ROOM,
        },
      );
      const calls = yield* jev.calls;

      expect([calls, result.output === OUTPUT, result.trimmed]).toEqual([NONE, true, false]);
    }),
  ));
