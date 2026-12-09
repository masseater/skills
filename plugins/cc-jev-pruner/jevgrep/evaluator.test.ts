import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, Option, Ref } from "effect";
import { Digest } from "effect/crypto";
import { TestClock } from "effect/testing";

import type { HttpReply } from "./evaluator-attempts.ts";
import { configFor, fakeSend, memoryCache, reply } from "./evaluator.test.support.ts";
import { makeEvaluator } from "./evaluator.ts";

/** @hime5 cc-jev-pruner.jevgrep-evaluator-test.ok */
const OK = 200;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test.unauthorized */
const UNAUTHORIZED = 401;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test.busy */
const BUSY = 503;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test.once */
const ONCE = 1;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test.twice */
const TWICE = 2;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-test.request */
const REQUEST = { state: { query: "events" }, questions: { useful: "Is the source useful?" } };

const evaluatorWith = Effect.fn("evaluatorWith")(function* evaluatorWith(
  replies: readonly HttpReply[],
) {
  const fake = yield* fakeSend(replies);
  const cache = yield* memoryCache();
  const evaluator = yield* makeEvaluator(configFor(fake, cache));
  return { fake, evaluator };
});

layer(Digest.layerWebCrypto)("makeEvaluator", (it) => {
  it.effect("asks System One on OpenRouter a noul question and returns its probability", () =>
    Effect.gen(function* asks() {
      const { fake, evaluator } = yield* evaluatorWith([
        reply(OK, { answers: { useful: { type: "noul", noul: 0.8 } } }),
      ]);
      const answers = yield* evaluator.evaluate(REQUEST, false);
      const sent = yield* Ref.get(fake.sent);

      expect(answers).toStrictEqual({ useful: 0.8 });
      expect(Option.getOrNull(Arr.head(sent))).toMatchObject({
        url: "https://openrouter.ai/api/v1/systemone",
        body: {
          model: "respan/span-01-lite",
          provider: { data_collection: "deny" },
          user: "local:app:jevgrep",
          questions: { useful: { type: "noul", instructions: "Is the source useful?" } },
        },
      });
    }),
  );

  it.effect("retries a server error once and then succeeds", () =>
    Effect.gen(function* retries() {
      const { evaluator } = yield* evaluatorWith([
        reply(BUSY, { error: "busy" }),
        reply(OK, { answers: { useful: { type: "noul", noul: 0.3 } } }),
      ]);
      const answers = yield* evaluator.evaluate(REQUEST, false);
      const requests = yield* evaluator.requests;

      expect([answers, requests]).toStrictEqual([{ useful: 0.3 }, TWICE]);
    }).pipe(TestClock.withLive),
  );
});

layer(Digest.layerWebCrypto)("makeEvaluator failures", (it) => {
  it.effect("fails as authentication on 401 and keeps the key out of the message", () =>
    Effect.gen(function* unauthorized() {
      const { evaluator } = yield* evaluatorWith([
        reply(UNAUTHORIZED, { error: { message: "bad key secret-key" } }),
      ]);
      const failure = yield* Effect.flip(evaluator.evaluate(REQUEST, false));

      expect([failure.kind, failure.message]).toStrictEqual([
        "authentication",
        "HTTP 401: bad key [redacted]",
      ]);
    }),
  );

  it.effect("never turns an answer without a probability into a score", () =>
    Effect.gen(function* invalid() {
      const { evaluator } = yield* evaluatorWith([
        reply(OK, { answers: {} }),
        reply(OK, { answers: { useful: { type: "noul", noul: TWICE } } }),
      ]);
      const failure = yield* Effect.flip(evaluator.evaluate(REQUEST, false));

      expect(failure.kind).toBe("provider");
    }).pipe(TestClock.withLive),
  );

  it.effect("answers a repeated request from the cache", () =>
    Effect.gen(function* cached() {
      const { evaluator } = yield* evaluatorWith([
        reply(OK, { answers: { useful: { type: "noul", noul: 0.6 } } }),
      ]);
      yield* evaluator.evaluate(REQUEST, false);
      const again = yield* evaluator.evaluate(REQUEST, false);
      const hits = yield* evaluator.cacheHits;
      const requests = yield* evaluator.requests;

      expect([again, hits, requests]).toStrictEqual([{ useful: 0.6 }, ONCE, ONCE]);
    }),
  );
});
