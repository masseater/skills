import type { HttpResponse, On } from "claude-code";
import { expect, test } from "claude-code/testing";
import type { Engine as TestEngine } from "claude-code/testing";

import {
  OPTIONS,
  answeredWith,
  awaited,
  choiceAnswer,
  nothing,
  runTest,
  withoutHost,
} from "./kit.test.support.ts";
import { CONFIDENT } from "./short-report.ts";
import { Array as Arr, Effect, Record as Rec, pipe } from "./vendor/effect.js";

const START = "ログイン画面の入力チェックを直します。";
const DONE = "メール欄の検証を直し、テストが通りました。";
const ASK = "パスワード欄も同じ直し方でよいですか。";

const WHOLE = Arr.join(
  [
    START,
    "まず src/login.tsx を読みました。",
    "検証関数が空文字を通していました。",
    "正規表現を直し、テストを足しました。",
    DONE,
    ASK,
  ],
  "\n",
);
const SHORT = Arr.join([START, DONE, "", ASK], "\n");

const ROLES = ["start", "detail", "detail", "detail", "done", "ask"];

const MESSAGE = {
  plugin: "cogload",
  component: "AssistantMessage",
  requestId: "m",
  surface: "desktop",
  props: { text: WHOLE, isFirstOfReply: true },
} as const;

const TURN = {
  answer: WHOLE,
  durationMs: 1,
  isAborted: false,
  turnId: "t",
  reason: "answer",
} as const;

const answered = (
  kind: string,
  roles: readonly string[],
): Promise<{ readonly value: HttpResponse }> =>
  answeredWith({
    kind: choiceAnswer(kind, CONFIDENT),
    ...pipe(
      roles,
      Arr.map((choice, index) => [`s${index}`, choiceAnswer(choice, CONFIDENT)] as const),
      Rec.fromEntries,
    ),
  });

const drawing = (on: On): void => {
  on("turn.complete", (_host, event) => ({ text: event.answer }));
  on("ui.render", (host, event) => {
    const { Text } = host.ui.resolve(event);
    if (event.component === "AssistantMessage") {
      return <Text>{event.props.text}</Text>;
    }

    return <Text />;
  });
};

const textsOf = (elements: readonly { readonly text: string }[]): readonly string[] =>
  pipe(
    elements,
    Arr.map((element) => element.text),
  );

const shownAfterTurn = Effect.fn("shownAfterTurn")(function* shownAfterTurn(engine: TestEngine) {
  const ui = yield* awaited(() => engine.ui.mount(MESSAGE));
  yield* awaited(() => engine.turn.complete(TURN));
  const found = yield* awaited(() => ui.findAll({ type: "Text" }));

  return textsOf(found);
});

test(
  "a report is drawn whole while it is written, then as start, result and question",
  OPTIONS,
  (engine: TestEngine, on: On) => {
    withoutHost(on);
    drawing(on);
    on("http.fetch", () => answered("report", ROLES));

    return runTest(
      Effect.gen(function* reportShortened() {
        const ui = yield* awaited(() => engine.ui.mount(MESSAGE));
        const written = yield* awaited(() => ui.findAll({ type: "Text" }));

        expect(textsOf(written)).toEqual([WHOLE]);

        yield* awaited(() => engine.turn.complete(TURN));
        const shown = yield* awaited(() => ui.findAll({ type: "Text" }));

        expect(textsOf(shown)).toEqual([SHORT]);
      }),
    );
  },
);

test("a message the model calls an answer stays whole", OPTIONS, (engine: TestEngine, on: On) => {
  withoutHost(on);
  drawing(on);
  on("http.fetch", () => answered("answer", []));

  return runTest(
    Effect.gen(function* answerStays() {
      const shown = yield* shownAfterTurn(engine);

      expect(shown).toEqual([WHOLE]);
    }),
  );
});

test(
  "when the gateway cannot be reached the message stays whole",
  OPTIONS,
  (engine: TestEngine, on: On) => {
    withoutHost(on);
    drawing(on);
    on("http.fetch", () => Promise.reject(new Error("offline")));

    return runTest(
      Effect.gen(function* offline() {
        const shown = yield* shownAfterTurn(engine);

        expect(shown).toEqual([WHOLE]);
      }),
    );
  },
);

test("without an API key the message stays whole and nothing is sent", (engine: TestEngine, on: On) => {
  const sent: string[] = [];
  withoutHost(on);
  drawing(on);
  on("http.fetch", (_host, event) => {
    sent.push(event.url);

    return answered("report", ROLES);
  });

  return runTest(
    Effect.gen(function* withoutKey() {
      const shown = yield* shownAfterTurn(engine);

      expect(shown).toEqual([WHOLE]);
      expect(sent).toEqual([]);
    }),
  );
});

const ENV: Readonly<Record<string, string>> = {
  CLOUDFLARE_ACCOUNT_ID: "account",
  CLOUDFLARE_API_TOKEN: "token",
};

test("the environment variables send the judgement when the configuration is empty", (engine: TestEngine, on: On) => {
  on("env.get", (_host, event) => ({ value: ENV[event.name] }));
  on("clock.now", () => ({ value: 0 }));
  on("store.get", nothing);
  on("store.set", nothing);
  drawing(on);
  on("http.fetch", () => answered("report", ROLES));

  return runTest(
    Effect.gen(function* fromEnvironment() {
      const shown = yield* shownAfterTurn(engine);

      expect(shown).toEqual([SHORT]);
    }),
  );
});
