import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.js";
import type { ConversationMessage } from "./bash-history.js";
import { choose } from "./choose.js";
import type { Engine } from "./engine.js";
import type { Ask } from "./jev.js";
import type { TrimFailure } from "./output-trim.js";
import {
  answersFor,
  contains,
  joined,
  lineAt,
  linesOf,
  NONE,
  ONE,
  repeated,
  runTest,
  stateTokensOf,
  trim,
} from "./output.test.support.js";
import { Array as Arr, Effect, Option, Record as Rec, Ref, Schema, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-ordering-test.lines */
const LINES = 600;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.words */
const WORDS = 12;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.release-at */
const RELEASE_AT = 45;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.contexts */
const CONTEXTS = 30;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.detail-words */
const DETAIL_WORDS = 200;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.state-tokens */
const STATE_TOKENS = 6000;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.requests */
const REQUESTS = 19;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.most-calls */
const MOST_CALLS = 20;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.chunks */
const CHUNKS = 30;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.padding */
const PADDING = 200;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.paddings */
const PADDINGS = [NONE, PADDING] as const;
/** @hime5 cc-jev-pruner.hooks-output-ordering-test.keep */
const KEEP = 1;

/** @hime5 cc-jev-pruner.hooks-output-ordering-test.log */
const LOG = linesOf(LINES, (index) =>
  choose(
    index === RELEASE_AT,
    "Selected release: artifact-cobalt.tar.gz",
    `progress module ${String(index)}: ${repeated("unchanged ", WORDS)}`,
  ),
);

const messagesWith = (padding: number): readonly ConversationMessage[] => [
  ...Arr.makeBy(CONTEXTS, (index) => ({
    role: "user" as const,
    text: `Context ${String(index)}: ${repeated("details ", DETAIL_WORDS)}`,
    toolUses: [],
  })),
  { role: "user", text: `KEEP_COBALT ${repeated("x", padding)}`, toolUses: [] },
];

/** @hime5 cc-jev-pruner.hooks-output-ordering-test.history */
const History = Schema.Struct({ history: Schema.Unknown });
const decodeHistory = Schema.decodeUnknownOption(History);

const historyOf = (state: object): string =>
  pipe(
    decodeHistory(state),
    Option.map((found) => jsonText(found.history)),
    Option.getOrElse(() => ""),
  );

/** @hime5 cc-jev-pruner.hooks-output-ordering-test.seen */
interface Seen {
  readonly calls: number;
  readonly histories: ReadonlySet<string>;
  readonly scored: ReadonlySet<string>;
  readonly largest: number;
}

const watching =
  (seen: Ref.Ref<Seen>): Ask =>
  (state, questions) => {
    const history = historyOf(state);
    const score = (id: string): number =>
      choose(id === "c3" && contains(history, "KEEP_COBALT"), KEEP, NONE);
    return seen.pipe(
      Ref.update((before) => ({
        calls: before.calls + ONE,
        histories: new Set([...before.histories, history]),
        scored: new Set([...before.scored, ...Rec.keys(questions)]),
        largest: Math.max(before.largest, stateTokensOf(state)),
      })),
      Effect.as(answersFor(questions, score)),
    );
  };

const ordered = (padding: number): Effect.Effect<readonly unknown[], TrimFailure, Engine> =>
  Effect.gen(function* allowance() {
    const seen = yield* Ref.make<Seen>({
      calls: NONE,
      histories: new Set(),
      scored: new Set(),
      largest: NONE,
    });
    const result = yield* trim(
      { command: "build", goal: "", output: joined(LOG), messages: messagesWith(padding) },
      watching(seen),
      { maxStateTokens: STATE_TOKENS, maxScoringRequests: REQUESTS },
    );
    const found = yield* Ref.get(seen);
    const histories = Arr.fromIterable(found.histories);
    return [
      found.calls < MOST_CALLS,
      found.largest <= STATE_TOKENS,
      histories.length,
      contains(
        Option.getOrElse(Arr.head(histories), () => ""),
        "KEEP_COBALT",
      ),
      found.scored.size,
      result.trimmed,
      contains(result.output, lineAt(LOG, RELEASE_AT)),
    ];
  });

test("the request allowance is spent on output whatever the final message length", () =>
  runTest(
    Effect.gen(function* allowances() {
      const results = yield* Effect.all(
        pipe(
          PADDINGS,
          Arr.map((padding) => ordered(padding)),
        ),
        { concurrency: 1 },
      );
      const expected = [true, true, ONE, true, CHUNKS, true, true];

      expect(results).toEqual([expected, expected]);
    }),
  ));
