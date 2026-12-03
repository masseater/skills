import { expect, test } from "claude-code/testing";

import { jsonText } from "./backend.ts";
import type { ConversationMessage } from "./bash-history.ts";
import { choose } from "./choose.ts";
import type { Engine } from "./engine.ts";
import type { Ask } from "./jev.ts";
import type { TrimFailure } from "./output-trim.ts";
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
} from "./output.test.support.ts";
import { Array as Arr, Effect, Option, Record as Rec, Ref, Schema, pipe } from "./vendor/effect.js";

const LINES = 600;
const WORDS = 12;
const RELEASE_AT = 45;
const CONTEXTS = 30;
const DETAIL_WORDS = 200;
const STATE_TOKENS = 6000;
const REQUESTS = 19;
const MOST_CALLS = 20;
const CHUNKS = 30;
const PADDING = 200;
const PADDINGS = [NONE, PADDING] as const;
const KEEP = 1;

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

const History = Schema.Struct({ history: Schema.Unknown });
const decodeHistory = Schema.decodeUnknownOption(History);

const historyOf = (state: object): string =>
  pipe(
    decodeHistory(state),
    Option.map((found) => jsonText(found.history)),
    Option.getOrElse(() => ""),
  );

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
    return Effect.andThen(
      Ref.update(seen, (before) => ({
        calls: before.calls + ONE,
        histories: new Set([...before.histories, history]),
        scored: new Set([...before.scored, ...Rec.keys(questions)]),
        largest: Math.max(before.largest, stateTokensOf(state)),
      })),
      Effect.succeed(answersFor(questions, score)),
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
