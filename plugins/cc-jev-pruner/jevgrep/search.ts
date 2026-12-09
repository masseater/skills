import { cacheRootEffect } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Path } from "effect";

import { jsonText } from "#hooks/index.ts";
import { makeCache } from "#jevgrep/cache.ts";
import { makeEvaluator } from "#jevgrep/evaluator.ts";
import { makeHttpSend } from "#jevgrep/http-send.ts";
import { countSent, makeSent, writeRequestLog } from "#jevgrep/request-log.ts";
import { retrieve } from "#jevgrep/retrieve.ts";
import { HOOK, backendFor, policyOf, projectDir, readerFor } from "#jevgrep/search-env.ts";
import type { PolicyArgs } from "#jevgrep/tools.ts";

/** @hime5 cc-jev-pruner.jevgrep-search.request-limit */
const REQUEST_LIMIT = 1000;

/** @hime5 cc-jev-pruner.jevgrep-search.search-args */
export interface SearchArgs extends PolicyArgs {
  readonly query: string;
  readonly root?: string | undefined;
}

const evaluatorFor = Effect.fn("evaluatorFor")(function* evaluatorFor(
  jev: Effect.Success<ReturnType<typeof backendFor>>,
  policyVersion: string,
  sent: Effect.Success<typeof makeSent>,
) {
  const cacheRoot = yield* cacheRootEffect([HOOK]);
  const cache = yield* makeCache(cacheRoot);
  const send = yield* makeHttpSend();
  return yield* makeEvaluator({
    backend: jev,
    cache,
    policyVersion,
    requestLimit: REQUEST_LIMIT,
    send,
    onRequest: (body) => countSent(sent, body),
  });
});

/** @internal */
export const search = Effect.fn("search")(function* search(args: SearchArgs) {
  const base = yield* projectDir();
  const path = yield* Path.Path;
  const jev = yield* backendFor(path.basename(base));
  const policy = policyOf(args);
  const reader = yield* readerFor(Option.fromUndefinedOr(args.root), policy);
  const sent = yield* makeSent;
  const evaluator = yield* evaluatorFor(jev, jsonText(policy), sent).pipe(
    Effect.mapError(() => "The search cache could not be opened."),
  );
  return yield* retrieve(reader, args.query, evaluator).pipe(
    Effect.ensuring(writeRequestLog(base, jev.model, sent)),
  );
});
