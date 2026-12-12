import { Array as Arr, Effect, Option, Ref, Schema } from "effect";

import { backendFrom, jsonText } from "#hooks/index.ts";
import type { JevBackend } from "#hooks/index.ts";
import type { Cache } from "#jevgrep/cache.ts";
import type { EvaluatorConfig, HttpReply, Send } from "#jevgrep/evaluator-attempts.ts";
import type { Answers } from "#jevgrep/provider-reply.ts";

/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.ok */
const OK = 200;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.failed */
const FAILED = 500;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.ok-end */
const OK_END = 300;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.limit */
const LIMIT = 100;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.next */
const NEXT = 1;
const decodeBody = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

export const BACKEND: JevBackend = backendFrom(
  { openrouter_api_key: "secret-key" },
  {
    OPENROUTER_API_KEY: "",
    OPENROUTER_MODEL: "",
    CC_JEV_TEACHER_ALLOW_TRAINING: "",
    GITHUB_ACTIONS: "",
    CLAUDE_CODE_REMOTE: "",
  },
  { project: "app", hook: "jevgrep", sessionId: "" },
);

export const reply = (status: number, body: unknown): HttpReply => ({
  status,
  ok: status >= OK && status < OK_END,
  text: jsonText(body),
  retryAfter: Option.none(),
});

/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.sent */
export interface Sent {
  readonly url: string;
  readonly body: unknown;
}

/** @hime5 cc-jev-pruner.jevgrep-evaluator-test-support.fake */
export interface Fake {
  readonly send: Send;
  readonly sent: Ref.Ref<readonly Sent[]>;
}

export const fakeSend = Effect.fn("fakeSend")(function* fakeSend(replies: readonly HttpReply[]) {
  const queue = yield* Ref.make(replies);
  const sent = yield* Ref.make<readonly Sent[]>([]);
  const send: Send = (request) =>
    Ref.update(sent, (all) => [
      ...all,
      { url: request.url, body: Option.getOrNull(decodeBody(request.body)) },
    ]).pipe(
      Effect.andThen(
        Ref.modify(queue, (left) => [
          Option.getOrElse(Arr.head(left), () => reply(FAILED, { error: "no more replies" })),
          Arr.drop(left, NEXT),
        ]),
      ),
    );
  return { send, sent } satisfies Fake;
});

export const memoryCache = Effect.fn("memoryCache")(function* memoryCache() {
  const entries = yield* Ref.make<Readonly<Record<string, Answers>>>({});
  return {
    get: (key: string): Effect.Effect<Option.Option<Answers>> =>
      entries.pipe(
        Ref.get,
        Effect.map((all) => Option.fromUndefinedOr(all[key])),
      ),
    put: (key: string, answers: Answers): Effect.Effect<void> =>
      Ref.update(entries, (all) => ({ ...all, [key]: answers })),
    issues: Effect.succeed([]),
  } satisfies Cache;
});

export const configFor = (fake: Fake, cache: Cache): EvaluatorConfig => ({
  backend: BACKEND,
  cache,
  policyVersion: "{}",
  requestLimit: LIMIT,
  send: fake.send,
  onRequest: () => Effect.void,
});
