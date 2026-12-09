import { layer as nodeServices } from "@effect/platform-node/NodeServices";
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
import type { PlatformError, Path } from "effect";
import { Digest } from "effect/crypto";
import { HttpClient, HttpClientError, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";

import type { Settings } from "./config.ts";
import { DEFAULT_CONTEXT } from "./plamo.ts";
import { appendHistory, history } from "./store.ts";
import type { Store } from "./store.ts";
import { SERVER_SLOTS, batchTranslator } from "./translator.ts";
import type { OnFailure } from "./translator.ts";

/** @hime5 plamo-ja.hooks.lib.translator.test.timeout-minutes */
const TIMEOUT_MINUTES = 1;
/** @hime5 plamo-ja.hooks.lib.translator.test.budget */
const BUDGET = 1000;

const SETTINGS: Settings = {
  url: "http://127.0.0.1:8000",
  context: DEFAULT_CONTEXT,
  glossary: [],
  form: Option.none(),
  timeout: Duration.minutes(TIMEOUT_MINUTES),
  historyBudget: BUDGET,
};

/** @hime5 plamo-ja.hooks.lib.translator.test.message */
const Message = Schema.Struct({ role: Schema.String, content: Schema.String });
/** @hime5 plamo-ja.hooks.lib.translator.test.sent-body */
const SentBody = Schema.Struct({
  messages: Schema.Array(Message),
  chat_template_kwargs: Schema.Record(Schema.String, Schema.Unknown),
});

type Sent = typeof SentBody.Type;

const decodeSent = Schema.decodeUnknownEffect(Schema.fromJsonString(SentBody));
const encodeReply = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 plamo-ja.hooks.lib.translator.test.long-en */
const LONG_EN = "This sentence is long enough to need a Japanese translation here.";
/** @hime5 plamo-ja.hooks.lib.translator.test.many */
const MANY = 10;
/** @hime5 plamo-ja.hooks.lib.translator.test.second */
const SECOND = 1;
/** @hime5 plamo-ja.hooks.lib.translator.test.only */
const ONLY = 1;
/** @hime5 plamo-ja.hooks.lib.translator.test.zero */
const ZERO = 0;

/** @hime5 plamo-ja.hooks.lib.translator.test.answer */
type Answer = Option.Option<string>;

/** @hime5 plamo-ja.hooks.lib.translator.test.server */
interface Server {
  readonly sent: Ref.Ref<readonly Sent[]>;
  readonly active: Ref.Ref<number>;
  readonly peak: Ref.Ref<number>;
}

const bodyOf = (request: HttpClientRequest.HttpClientRequest): string => {
  const { body } = request;
  if ("body" in body && body.body instanceof Uint8Array) {
    return new TextDecoder().decode(body.body);
  }
  return "";
};

const refused = (
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<never, HttpClientError.HttpClientError> =>
  Effect.fail(
    new HttpClientError.HttpClientError({
      reason: new HttpClientError.TransportError({ request, description: "ECONNREFUSED" }),
    }),
  );

const respond = (
  request: HttpClientRequest.HttpClientRequest,
  answer: Answer,
): Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> =>
  Option.match(answer, {
    onNone: () => refused(request),
    onSome: (content) =>
      encodeReply({ choices: [{ message: { content } }] }).pipe(
        Effect.orDie,
        Effect.map((json) => HttpClientResponse.fromWeb(request, new Response(json))),
      ),
  });

const counted = Effect.fn("counted")(function* counted(server: Server, sent: Sent) {
  yield* Ref.update(server.sent, Arr.append(sent));
  const active = yield* Ref.updateAndGet(server.active, (count) => count + ONLY);
  yield* Ref.update(server.peak, (peak) => Math.max(peak, active));
  yield* Effect.yieldNow;
  yield* Ref.update(server.active, (count) => count - ONLY);
});

const serving = Effect.fn("serving")(function* serving(
  answers: readonly Answer[],
  fallback: Answer,
) {
  const queue = yield* Ref.make(answers);
  const server: Server = {
    sent: yield* Ref.make<readonly Sent[]>([]),
    active: yield* Ref.make(ZERO),
    peak: yield* Ref.make(ZERO),
  };
  const client = HttpClient.make((request) =>
    Effect.gen(function* handle() {
      const sent = yield* request.pipe(bodyOf, decodeSent, Effect.orDie);
      yield* counted(server, sent);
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

const setup = Effect.fn("setup")(function* setup(
  answers: readonly Answer[],
  fallback: Answer,
  onFailure: OnFailure = ignored,
) {
  const fs = yield* FileSystem.FileSystem;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "plamo-ja-" });
  const store: Store = { dataDir: dir };
  const { server, client } = yield* serving(answers, fallback);
  const batch = batchTranslator({ store, sessionId: "s", settings: SETTINGS }, onFailure);
  const translate = (
    sources: readonly string[],
  ): Effect.Effect<
    readonly string[],
    PlatformError.PlatformError | Schema.SchemaError,
    FileSystem.FileSystem | Path.Path
  > => batch(sources).pipe(Effect.provideService(HttpClient.HttpClient, client));
  return { store, server, translate };
});

const rolesAt = (sent: readonly Sent[], index: number): readonly string[] =>
  pipe(
    Arr.get(sent, index),
    Option.match({
      onNone: (): readonly string[] => [],
      onSome: (one) =>
        pipe(
          one.messages,
          Arr.map((message) => message.role),
        ),
    }),
  );

const secondRoles = Effect.fn("secondRoles")(function* secondRoles(server: Server) {
  const sent = yield* Ref.get(server.sent);
  return rolesAt(sent, SECOND);
});

/** @hime5 plamo-ja.hooks.lib.translator.test.test-services */
const TestServices = Layer.mergeAll(nodeServices, Digest.layerWebCrypto);

layer(TestServices)("batchTranslator の履歴", (it) => {
  it.effect("訳を返し、履歴に足す", () =>
    Effect.gen(function* returns() {
      const { store, server, translate } = yield* setup([], Option.some("テストは通った。"));
      const first = yield* translate(["The test passed."]);
      const kept = yield* history(store, "s", SETTINGS.historyBudget);
      yield* translate(["Next."]);
      const sent = yield* Ref.get(server.sent);
      const kwargs = pipe(
        Arr.get(sent, SECOND),
        Option.map((one) => one.chat_template_kwargs),
      );

      expect(first).toStrictEqual(["テストは通った。"]);
      expect(kept).toStrictEqual([{ en: "The test passed.", ja: "テストは通った。" }]);
      expect(rolesAt(sent, SECOND)).toStrictEqual(["user", "assistant", "user"]);
      expect(kwargs).toMatchObject(Option.some({ source_lang: "en", target_lang: "ja" }));
    }),
  );

  it.effect("壊れた訳は履歴なしで訳し直す", () =>
    Effect.gen(function* retries() {
      const fixed = "この文は日本語に訳す必要がある。";
      const { store, server, translate } = yield* setup([Option.some(LONG_EN)], Option.some(fixed));
      yield* appendHistory(store, "s", [{ en: "Old.", ja: "古い。" }]);
      const done = yield* translate([LONG_EN]);
      const roles = yield* secondRoles(server);

      expect(done).toStrictEqual([fixed]);
      expect(roles).toHaveLength(ONLY);
    }),
  );
});

layer(TestServices)("batchTranslator の並列", (it) => {
  it.effect("同じバッチの本文は同じ履歴で並列に訳し、順に履歴へ足す", () =>
    Effect.gen(function* parallel() {
      const answers = [Option.some("一つ目。"), Option.some("二つ目。")];
      const { store, server, translate } = yield* setup(answers, Option.none());
      const done = yield* translate(["One.", "Two."]);
      const roles = yield* secondRoles(server);
      const kept = yield* history(store, "s", SETTINGS.historyBudget);
      const sources = pipe(
        kept,
        Arr.map((pair) => pair.en),
      );

      expect(done).toStrictEqual(["一つ目。", "二つ目。"]);
      expect(roles).toHaveLength(ONLY);
      expect(sources).toStrictEqual(["One.", "Two."]);
    }),
  );
});

layer(TestServices)("batchTranslator の失敗", (it) => {
  it.effect("サーバーに届かなければ英文を返し、失敗を知らせる", () =>
    Effect.gen(function* unreachable() {
      const failed = yield* Ref.make<readonly string[]>([]);
      const { store, translate } = yield* setup([], Option.none(), (failure) =>
        Ref.update(failed, Arr.append(failure.en)),
      );
      const done = yield* translate(["Hello."]);
      const reported = yield* Ref.get(failed);
      const kept = yield* history(store, "s", SETTINGS.historyBudget);

      expect([done, reported, kept]).toStrictEqual([["Hello."], ["Hello."], []]);
    }),
  );

  it.effect("サーバーの枠より多くは同時に送らない", () =>
    Effect.gen(function* limits() {
      const { server, translate } = yield* setup([], Option.some("訳。"));
      const sources = Arr.makeBy(MANY, (index) => `Line ${index}.`);
      const done = yield* translate(sources);
      const peak = yield* Ref.get(server.peak);

      expect(done).toHaveLength(MANY);
      expect(peak).toBe(SERVER_SLOTS);
    }),
  );

  it.effect("失敗した本文は履歴なしでもう一度送る", () =>
    Effect.gen(function* resends() {
      const { store, server, translate } = yield* setup([Option.none()], Option.some("やあ。"));
      yield* appendHistory(store, "s", [{ en: "Old.", ja: "古い。" }]);
      const done = yield* translate(["Hi."]);
      const roles = yield* secondRoles(server);

      expect(done).toStrictEqual(["やあ。"]);
      expect(roles).toHaveLength(ONLY);
    }),
  );
});
