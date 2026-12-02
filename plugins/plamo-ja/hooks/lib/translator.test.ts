import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { Digest } from "effect/crypto";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Duration,
  Effect,
  FileSystem,
  Layer,
  Option,
  Ref,
  Schema,
  pipe,
} from "effect";
import { HttpClient, HttpClientError, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";

import type { Settings } from "./config.ts";
import { DEFAULT_CONTEXT } from "./plamo.ts";
import { appendHistory, history } from "./store.ts";
import type { Store } from "./store.ts";
import { SERVER_SLOTS, batchTranslator } from "./translator.ts";
import type { OnFailure } from "./translator.ts";

const SETTINGS: Settings = {
  url: "http://127.0.0.1:8000",
  context: DEFAULT_CONTEXT,
  glossary: [],
  form: Option.none(),
  timeout: Duration.minutes(1),
  historyBudget: 1000,
};

const SENT = Schema.fromJsonString(
  Schema.Struct({
    messages: Schema.Array(Schema.Struct({ role: Schema.String, content: Schema.String })),
    chat_template_kwargs: Schema.Record(Schema.String, Schema.Unknown),
  }),
);

type Sent = typeof SENT.Type;

const decodeSent = Schema.decodeUnknownEffect(SENT);
const encodeReply = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const LONG_EN = "This sentence is long enough to need a Japanese translation here.";
const MANY = 10;
const SECOND = 1;
const ONLY = 1;

type Answer = Option.Option<string>;

interface Server {
  readonly sent: Ref.Ref<readonly Sent[]>;
  readonly active: Ref.Ref<number>;
  readonly peak: Ref.Ref<number>;
}

const bodyOf = (request: HttpClientRequest.HttpClientRequest): string => {
  if (request.body._tag === "Uint8Array") {
    return new TextDecoder().decode(request.body.body);
  }
  return "";
};

const respond = (request: HttpClientRequest.HttpClientRequest, answer: Answer) =>
  Option.match(answer, {
    onNone: () =>
      Effect.fail(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.TransportError({ request, description: "ECONNREFUSED" }),
        }),
      ),
    onSome: (content) =>
      encodeReply({ choices: [{ message: { content } }] }).pipe(
        Effect.orDie,
        Effect.map((json) => HttpClientResponse.fromWeb(request, new Response(json))),
      ),
  });

const serving = Effect.fn("serving")(function* serving(
  answers: readonly Answer[],
  fallback: Answer,
) {
  const queue = yield* Ref.make(answers);
  const server: Server = {
    sent: yield* Ref.make<readonly Sent[]>([]),
    active: yield* Ref.make(0),
    peak: yield* Ref.make(0),
  };
  const client = HttpClient.make((request) =>
    Effect.gen(function* handle() {
      const sent = yield* Effect.orDie(decodeSent(bodyOf(request)));
      yield* Ref.update(server.sent, Arr.append(sent));
      const active = yield* Ref.updateAndGet(server.active, (count) => count + ONLY);
      yield* Ref.update(server.peak, (peak) => Math.max(peak, active));
      yield* Effect.yieldNow;
      yield* Ref.update(server.active, (count) => count - ONLY);
      const answer = yield* Ref.modify(queue, (left) =>
        Arr.match(left, {
          onEmpty: () => [fallback, left] as const,
          onNonEmpty: ([next, ...rest]) => [next, rest] as const,
        }),
      );
      return yield* respond(request, answer);
    }),
  );
  return { server, client };
});

const ignored: OnFailure = () => Effect.void;

const setup = Effect.fn("setup")(function* setup(answers: readonly Answer[], fallback: Answer) {
  const fs = yield* FileSystem.FileSystem;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "plamo-ja-" });
  const store: Store = { dataDir: dir };
  const { server, client } = yield* serving(answers, fallback);
  return { store, server, layer: Layer.succeed(HttpClient.HttpClient, client) };
});

const messagesAt = (sent: readonly Sent[], index: number): readonly string[] =>
  pipe(
    Arr.get(sent, index),
    Option.match({
      onNone: (): readonly string[] => [],
      onSome: (one) => Arr.map(one.messages, (message) => message.role),
    }),
  );

layer(Layer.mergeAll(nodeServices, Digest.layerWebCrypto))("batchTranslator", (it) => {
  it.effect("訳を返し、履歴に足す", () =>
    Effect.scoped(
      Effect.gen(function* returns() {
        const { store, server, layer: http } = yield* setup([], Option.some("テストは通った。"));
        const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, ignored);
        expect(yield* batch(["The test passed."]).pipe(Effect.provide(http))).toStrictEqual([
          "テストは通った。",
        ]);
        expect(yield* history(store, "s", SETTINGS.historyBudget)).toStrictEqual([
          { en: "The test passed.", ja: "テストは通った。" },
        ]);
        yield* batch(["Next."]).pipe(Effect.provide(http));
        const sent = yield* Ref.get(server.sent);
        expect(messagesAt(sent, SECOND)).toStrictEqual(["user", "assistant", "user"]);
        expect(
          Arr.get(sent, SECOND).pipe(Option.map((one) => one.chat_template_kwargs)),
        ).toMatchObject(Option.some({ source_lang: "en", target_lang: "ja" }));
      }),
    ),
  );

  it.effect("壊れた訳は履歴なしで訳し直す", () =>
    Effect.scoped(
      Effect.gen(function* retries() {
        const {
          store,
          server,
          layer: http,
        } = yield* setup([Option.some(LONG_EN)], Option.some("この文は日本語に訳す必要がある。"));
        yield* appendHistory(store, "s", [{ en: "Old.", ja: "古い。" }]);
        const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, ignored);
        expect(yield* batch([LONG_EN]).pipe(Effect.provide(http))).toStrictEqual([
          "この文は日本語に訳す必要がある。",
        ]);
        expect(messagesAt(yield* Ref.get(server.sent), SECOND)).toHaveLength(ONLY);
      }),
    ),
  );

  it.effect("同じバッチの本文は同じ履歴で並列に訳し、順に履歴へ足す", () =>
    Effect.scoped(
      Effect.gen(function* parallel() {
        const {
          store,
          server,
          layer: http,
        } = yield* setup([Option.some("一つ目。"), Option.some("二つ目。")], Option.none());
        const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, ignored);
        expect(yield* batch(["One.", "Two."]).pipe(Effect.provide(http))).toStrictEqual([
          "一つ目。",
          "二つ目。",
        ]);
        expect(messagesAt(yield* Ref.get(server.sent), SECOND)).toHaveLength(ONLY);
        const kept = yield* history(store, "s", SETTINGS.historyBudget);
        expect(Arr.map(kept, (pair) => pair.en)).toStrictEqual(["One.", "Two."]);
      }),
    ),
  );

  it.effect("サーバーに届かなければ英文を返し、失敗を知らせる", () =>
    Effect.scoped(
      Effect.gen(function* unreachable() {
        const { store, layer: http } = yield* setup([], Option.none());
        const failed = yield* Ref.make<readonly string[]>([]);
        const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, (failure) =>
          Ref.update(failed, Arr.append(failure.en)),
        );
        expect(yield* batch(["Hello."]).pipe(Effect.provide(http))).toStrictEqual(["Hello."]);
        expect(yield* Ref.get(failed)).toStrictEqual(["Hello."]);
        expect(yield* history(store, "s", SETTINGS.historyBudget)).toStrictEqual([]);
      }),
    ),
  );

  it.effect("サーバーの枠より多くは同時に送らない", () =>
    Effect.scoped(
      Effect.gen(function* limits() {
        const { store, server, layer: http } = yield* setup([], Option.some("訳。"));
        const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, ignored);
        const sources = Arr.makeBy(MANY, (index) => `Line ${index}.`);
        expect(yield* batch(sources).pipe(Effect.provide(http))).toHaveLength(MANY);
        expect(yield* Ref.get(server.peak)).toBe(SERVER_SLOTS);
      }),
    ),
  );

  it.effect("失敗した本文は履歴なしでもう一度送る", () =>
    Effect.scoped(
      Effect.gen(function* resends() {
        const { store, server, layer: http } = yield* setup([Option.none()], Option.some("やあ。"));
        yield* appendHistory(store, "s", [{ en: "Old.", ja: "古い。" }]);
        const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, ignored);
        expect(yield* batch(["Hi."]).pipe(Effect.provide(http))).toStrictEqual(["やあ。"]);
        expect(messagesAt(yield* Ref.get(server.sent), SECOND)).toHaveLength(ONLY);
      }),
    ),
  );
});
