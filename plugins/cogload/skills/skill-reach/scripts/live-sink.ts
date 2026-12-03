import { layerTest } from "@effect/platform-node/NodeHttpServer";
import {
  Array as Arr,
  Context,
  Effect,
  Layer,
  MutableRef,
  Option,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { Scope } from "effect";
import type { HttpServerError } from "effect/http";
import { HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";

import type { Received } from "./live-otel.ts";

const LOOPBACK = "127.0.0.1";
const decodeJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

const linesOf = (text: string): Option.Option<unknown> => {
  const lines = pipe(
    Str.split("\n")(text),
    Arr.filter(Str.isNonEmpty),
    Arr.map((line) => decodeJson(line)),
  );
  const decoded: unknown = Arr.getSomes(lines);
  return Option.liftPredicate(
    decoded,
    () => Arr.isReadonlyArrayNonEmpty(lines) && pipe(lines, Arr.every(Option.isSome)),
  );
};

export const bodyOf = (text: string): unknown =>
  pipe(
    decodeJson(text),
    Option.orElse(() => linesOf(text)),
    Option.getOrElse((): unknown => text),
  );

const gunzip = (raw: Uint8Array): Effect.Effect<string> =>
  Effect.promise(() =>
    new Response(
      new Blob([Uint8Array.from(raw)]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).text(),
  );

const isGzip = (request: HttpServerRequest.HttpServerRequest): boolean =>
  pipe(
    [request.headers["content-encoding"], request.headers["content-type"]],
    Arr.some((value) => Option.exists(Option.fromUndefinedOr(value), Str.includes("gzip"))),
  );

const textOf = (
  request: HttpServerRequest.HttpServerRequest,
  raw: Uint8Array,
): Effect.Effect<string> => {
  if (isGzip(request)) {
    return gunzip(raw);
  }
  return Effect.succeed(new TextDecoder().decode(raw));
};

const recordInto = (
  received: MutableRef.MutableRef<readonly Received[]>,
): Effect.Effect<
  HttpServerResponse.HttpServerResponse,
  HttpServerError.HttpServerError,
  HttpServerRequest.HttpServerRequest
> =>
  HttpServerRequest.HttpServerRequest.pipe(
    Effect.flatMap((request) =>
      request.arrayBuffer.pipe(
        Effect.flatMap((buffer) => textOf(request, new Uint8Array(buffer))),
        Effect.map((text) => {
          MutableRef.update(received, (all) => [...all, { path: request.url, body: bodyOf(text) }]);
          return HttpServerResponse.text("{}", { contentType: "application/json" });
        }),
      ),
    ),
  );

const originOf = (address: object): string =>
  Option.match(Option.liftPredicate(address, Predicate.hasProperty("port")), {
    onSome: ({ port }) => `http://${LOOPBACK}:${String(port)}`,
    onNone: () => "",
  });

export interface Sink {
  readonly url: string;
  readonly received: Effect.Effect<readonly Received[]>;
}

export const sink: Effect.Effect<Sink, never, Scope.Scope> = Effect.gen(function* sinkOf() {
  const received = MutableRef.make<readonly Received[]>([]);
  const server = yield* Layer.build(layerTest).pipe(
    Effect.orDie,
    Effect.map(Context.get(HttpServer.HttpServer)),
  );
  yield* server.serve(recordInto(received));
  return { url: originOf(server.address), received: Effect.sync(() => MutableRef.get(received)) };
});
