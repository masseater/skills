import { Duration, Effect } from "effect";
import { Headers, HttpClient, HttpClientRequest } from "effect/http";

import type { SystemOneRequest } from "#hooks/index.ts";
import type { HttpReply, Send, SendFailure } from "#jevgrep/evaluator-attempts.ts";

/** @hime5 cc-jev-pruner.jevgrep-http-send.timeout-seconds */
const TIMEOUT_SECONDS = 15;
/** @hime5 cc-jev-pruner.jevgrep-http-send.ok-first */
const OK_FIRST = 200;
/** @hime5 cc-jev-pruner.jevgrep-http-send.ok-end */
const OK_END = 300;
/** @hime5 cc-jev-pruner.jevgrep-http-send.timeout */
const TIMEOUT = Duration.seconds(TIMEOUT_SECONDS);

const requestOf = (request: SystemOneRequest): HttpClientRequest.HttpClientRequest =>
  HttpClientRequest.post(request.url).pipe(
    HttpClientRequest.setHeaders(request.headers),
    HttpClientRequest.bodyText(request.body, "application/json"),
  );

/** @internal */
export const makeHttpSend = Effect.fn("makeHttpSend")(function* makeHttpSend() {
  const client = yield* HttpClient.HttpClient;
  const send: Send = (request) =>
    Effect.gen(function* sent() {
      const response = yield* client.execute(requestOf(request));
      const text = yield* response.text;
      return {
        status: response.status,
        ok: response.status >= OK_FIRST && response.status < OK_END,
        text,
        retryAfter: Headers.get(response.headers, "retry-after"),
      } satisfies HttpReply;
    }).pipe(
      Effect.mapError((): SendFailure => "network"),
      Effect.timeoutOrElse({
        duration: TIMEOUT,
        orElse: () => Effect.fail<SendFailure>("timeout"),
      }),
    );
  return send;
});
