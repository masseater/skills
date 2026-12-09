import type { HttpResponse, On, SessionMessage } from "claude-code";
import { expect, test } from "claude-code/testing";
import type { Engine as TestEngine } from "claude-code/testing";

import {
  OPTIONS,
  answeredWith,
  awaited,
  choiceAnswer,
  failedCall,
  runTest,
  withoutHost,
} from "./kit.test.support.ts";
import { CONFIDENT, candidatesOf, urlsIn } from "./source-check.ts";
import { Array as Arr, Effect, Record as Rec, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.source-check.test.stop */
const STOP = { stop_hook_active: false };
/** @hime5 cogload.hooks.source-check.test.stop-again */
const STOP_AGAIN = { stop_hook_active: true };
/** @hime5 cogload.hooks.source-check.test.unsure */
const UNSURE = 0.5;

/** @hime5 cogload.hooks.source-check.test.official */
const OFFICIAL = "https://developers.cloudflare.com/workers-ai/platform/pricing/";
/** @hime5 cogload.hooks.source-check.test.blog */
const BLOG = "https://example-blog.dev/posts/workers-ai-pricing";

/** @hime5 cogload.hooks.source-check.test.turn */
const TURN: readonly SessionMessage[] = [
  { role: "user", text: "Workers AI の料金を調べて", toolUses: [] },
  {
    role: "assistant",
    text: "",
    toolUses: [{ tool_use_id: "a", tool: "WebFetch", input: { url: BLOG }, text: "ブログの本文" }],
  },
  { role: "assistant", text: `料金は ${BLOG} によると 1M あたり 0.04 ドルです。`, toolUses: [] },
];

const judged = (choices: readonly string[]): Promise<{ readonly value: HttpResponse }> =>
  answeredWith(
    pipe(
      choices,
      Arr.map((choice, index) => [`u${index}`, choiceAnswer(choice, CONFIDENT)] as const),
      Rec.fromEntries,
    ),
  );

const sessionWith = (on: On, messages: readonly SessionMessage[]): void => {
  withoutHost(on);
  on("session.messages", () => ({ value: [...messages] }));
  on("classic.Stop", () => ({}));
};

test("urls are read from prose without the punctuation that follows them", () => {
  expect(urlsIn(`見てください（${OFFICIAL}）。また ${BLOG}.`)).toEqual([OFFICIAL, BLOG]);
});

test("pages the owner pasted into the prompt and local addresses are not judged", () => {
  const turn = {
    request: `この ${BLOG} を読んで`,
    answer: `${BLOG} と http://localhost:3000/ と ${OFFICIAL} を見ました`,
    fetched: [],
  };

  expect(
    pipe(
      candidatesOf(turn),
      Arr.map(({ url }) => url),
    ),
  ).toEqual([OFFICIAL]);
});

test(
  "a turn that rested on a third-party page is sent back once",
  OPTIONS,
  (engine: TestEngine, on: On) => {
    sessionWith(on, TURN);
    on("http.fetch", () => judged(["third_party"]));

    return runTest(
      Effect.gen(function* sentBackOnce() {
        const first = yield* awaited(() => engine.classic.Stop(STOP));

        expect(first.block).toContain(BLOG);

        const again = yield* awaited(() => engine.classic.Stop(STOP_AGAIN));

        expect(again.block).toBeUndefined();
      }),
    );
  },
);

const passes = (
  name: string,
  reply: () => { readonly value: HttpResponse } | Promise<{ readonly value: HttpResponse }>,
): void => {
  test(name, OPTIONS, (engine: TestEngine, on: On) => {
    sessionWith(on, TURN);
    on("http.fetch", reply);

    return runTest(
      Effect.gen(function* passed() {
        const stopped = yield* awaited(() => engine.classic.Stop(STOP));

        expect(stopped.block).toBeUndefined();
      }),
    );
  });
};

passes("a turn passes when the pages are official", () => judged(["official"]));

passes("a turn passes when the model is not sure", () =>
  answeredWith({ u0: choiceAnswer("third_party", UNSURE) }),
);

passes("a turn passes when the call fails", failedCall);

/** @hime5 cogload.hooks.source-check.test.no-pages */
const NO_PAGES: readonly SessionMessage[] = [
  { role: "user", text: "直して", toolUses: [] },
  { role: "assistant", text: "直しました", toolUses: [] },
];

test("a turn that read no web page makes no model call", OPTIONS, (engine: TestEngine, on: On) => {
  const calls: string[] = [];
  sessionWith(on, NO_PAGES);
  on("http.fetch", (_host, event) => {
    calls.push(event.url);

    return judged([]);
  });

  return runTest(
    Effect.gen(function* noCall() {
      const stopped = yield* awaited(() => engine.classic.Stop(STOP));

      expect(stopped.block).toBeUndefined();
      expect(calls).toEqual([]);
    }),
  );
});
