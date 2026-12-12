import { expect, test } from "claude-code/testing";

import { historyEntries } from "./bash-history.js";
import type { ConversationMessage } from "./bash-history.js";
import { choose } from "./choose.js";
import type { Engine } from "./engine.js";
import { historyTextOf, message, OUTPUT } from "./history.test.support.js";
import type { Ask } from "./jev.js";
import type { TrimFailure } from "./output-trim.js";
import type { TrimResult } from "./output-types.js";
import { answersFor, contains, NONE, ONE, repeated, runTest, trim } from "./output.test.support.js";
import {
  Array as Arr,
  Deferred,
  Effect,
  Fiber,
  Option,
  Record as Rec,
  Ref,
  Schema,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-history-test.steps */
const STEPS = 30;
/** @hime5 cc-jev-pruner.hooks-output-history-test.step-words */
const STEP_WORDS = 200;
/** @hime5 cc-jev-pruner.hooks-output-history-test.state-tokens */
const STATE_TOKENS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-history-test.many-requests */
const MANY_REQUESTS = 200;
/** @hime5 cc-jev-pruner.hooks-output-history-test.chunks */
const CHUNKS = 10;
/** @hime5 cc-jev-pruner.hooks-output-history-test.wanted */
const WANTED = 0.9;
/** @hime5 cc-jev-pruner.hooks-output-history-test.unwanted */
const UNWANTED = 0.1;
/** @hime5 cc-jev-pruner.hooks-output-history-test.fourth */
const FOURTH = 3;
/** @hime5 cc-jev-pruner.hooks-output-history-test.settle-2 */
const SETTLE = 200;

const TRANSCRIPT: readonly ConversationMessage[] = [
  message("user", "Preserve artifact alpha even if the build is successful."),
  message("assistant", "Alpha is needed for deployment."),
];

const recording =
  (states: Ref.Ref<readonly object[]>): Ask =>
  (state, questions) =>
    states.pipe(
      Ref.update((seen) => [...seen, state]),
      Effect.as(answersFor(questions, () => NONE)),
    );

test("the state carries the task, command, history and chunks", () =>
  runTest(
    Effect.gen(function* fullState() {
      const states = yield* Ref.make<readonly object[]>([]);
      yield* trim(
        { command: "build", goal: "Build now.", output: OUTPUT, messages: TRANSCRIPT },
        recording(states),
      );
      const sent = yield* Ref.get(states);

      expect(sent.length).toBe(ONE);

      Arr.head(sent)
        .pipe(
          Option.getOrElse(() => ({})),
          expect,
        )
        .toMatchObject({
          task: "Build now.",
          command: "build",
          history: historyEntries(TRANSCRIPT),
        });
    }),
  ));

/** @hime5 cc-jev-pruner.hooks-output-history-test.scored */
const Scored = Schema.Struct({
  history: Schema.Unknown,
  chunks: Schema.Array(Schema.Struct({ id: Schema.String })),
});
const decodeScored = Schema.decodeUnknownOption(Scored);

/** @hime5 cc-jev-pruner.hooks-output-history-test.waiting */
interface Waiting {
  readonly started: Ref.Ref<number>;
  readonly seen: Ref.Ref<ReadonlyMap<string, ReadonlySet<string>>>;
  readonly unasked: Ref.Ref<number>;
  readonly release: Deferred.Deferred<boolean>;
}

const chunkIdsOf = (state: object): ReadonlySet<string> =>
  new Set(
    pipe(
      decodeScored(state),
      Option.map((found) => found.chunks),
      Option.getOrElse(() => []),
      Arr.map((chunk) => chunk.id),
    ),
  );

const seenWith = (
  seen: ReadonlyMap<string, ReadonlySet<string>>,
  history: string,
  ids: readonly string[],
): ReadonlyMap<string, ReadonlySet<string>> =>
  new Map([...seen, [history, new Set([...(seen.get(history) ?? []), ...ids])]]);

const waitingAsk =
  (waiting: Waiting): Ask =>
  (state, questions) => {
    const history = historyTextOf(state);
    const ids = Rec.keys(questions);
    const inState = chunkIdsOf(state);
    const score = (id: string): number =>
      choose(id === "c4" && contains(history, "REQUIRED_BY_TOOL_RESULT"), WANTED, UNWANTED);
    return Effect.gen(function* waited() {
      yield* Ref.update(waiting.started, (count) => count + ONE);
      yield* Ref.update(waiting.seen, (seen) => seenWith(seen, history, ids));
      const missing = pipe(
        ids,
        Arr.filter((id) => !inState.has(id)),
      ).length;
      yield* Ref.update(waiting.unasked, (count) => count + missing);
      yield* Deferred.await(waiting.release);
      return answersFor(questions, score);
    });
  };

const SEGMENTED: readonly ConversationMessage[] = [
  message("user", "Keep alpha."),
  ...Arr.makeBy(STEPS, (index) =>
    message("assistant", `step ${String(index)} ${repeated("details ", STEP_WORDS)}`),
  ),
  message("user", "", { toolResults: [{ tool_use_id: "read", text: "REQUIRED_BY_TOOL_RESULT" }] }),
];

/** @hime5 cc-jev-pruner.hooks-output-history-test.settle */
const settle = Effect.repeat(Effect.yieldNow, { times: SETTLE });

const makeWaiting: Effect.Effect<Waiting> = Effect.gen(function* made() {
  return {
    started: yield* Ref.make(NONE),
    seen: yield* Ref.make<ReadonlyMap<string, ReadonlySet<string>>>(new Map()),
    unasked: yield* Ref.make(NONE),
    release: yield* Deferred.make<boolean>(),
  };
});

/** @hime5 cc-jev-pruner.hooks-output-history-test.all-chunks */
const ALL_CHUNKS = Arr.makeBy(CHUNKS, (index) => `c${String(index + ONE)}`);

const sawEveryChunk = (seen: ReadonlyMap<string, ReadonlySet<string>>): boolean =>
  pipe(
    Arr.fromIterable(seen.values()),
    Arr.every(
      (ids) =>
        ids.size === CHUNKS &&
        pipe(
          ALL_CHUNKS,
          Arr.every((id) => ids.has(id)),
        ),
    ),
  );

const releasedTrim = (
  waiting: Waiting,
): Effect.Effect<readonly [number, number, TrimResult], TrimFailure, Engine> =>
  Effect.gen(function* released() {
    const input = { command: "build", goal: "Build now.", output: OUTPUT, messages: SEGMENTED };
    const options = { maxStateTokens: STATE_TOKENS, maxScoringRequests: MANY_REQUESTS };
    const fiber = yield* Effect.forkChild(trim(input, waitingAsk(waiting), options));
    yield* settle;
    const startedBefore = yield* Ref.get(waiting.started);
    const seenBefore = yield* Ref.get(waiting.seen);
    yield* Deferred.succeed(waiting.release, true);
    const result = yield* Fiber.join(fiber);
    return [startedBefore, seenBefore.size, result] as const;
  });

test("only the newest history segment is sent and chunks are scored in parallel", () =>
  runTest(
    Effect.gen(function* newest() {
      const waiting = yield* makeWaiting;
      const [startedBefore, seenBefore, result] = yield* releasedTrim(waiting);
      const seen = yield* Ref.get(waiting.seen);
      const unasked = yield* Ref.get(waiting.unasked);
      const histories = Arr.join(Arr.fromIterable(seen.keys()), "");

      expect([
        startedBefore > ONE,
        seenBefore,
        unasked,
        sawEveryChunk(seen),
        contains(histories, "Keep alpha."),
        contains(histories, "REQUIRED_BY_TOOL_RESULT"),
        Option.getOrElse(Arr.get(result.scores, FOURTH), () => NONE),
        contains(result.output, "module 65:"),
        contains(result.output, "module 105:"),
        result.trimmed,
      ]).toEqual([true, ONE, NONE, true, false, true, WANTED, true, false, true]);
    }),
  ));
