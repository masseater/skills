import { Effect, Option, Record as Rec, Ref, Semaphore, pipe } from "effect";
import { Digest } from "effect/crypto";

import { jsonText, choose } from "#hooks/index.ts";
import type { EvaluationFailed } from "#jevgrep/evaluation-failed.ts";
import { MAX_CONCURRENT, attempts, guarded } from "#jevgrep/evaluator-attempts.ts";
import type { EvaluatorConfig, State } from "#jevgrep/evaluator-attempts.ts";
import type { Answers } from "#jevgrep/provider-reply.ts";
import { validCached } from "#jevgrep/provider-reply.ts";
import type { EvaluationRequest } from "#jevgrep/requests.ts";
import type { Tally } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-evaluator.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-evaluator.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-evaluator.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.jevgrep-evaluator.cache-schema */
const CACHE_SCHEMA = 1;

/** @hime5 cc-jev-pruner.jevgrep-evaluator.evaluator */
export interface Evaluator {
  readonly evaluate: (
    request: EvaluationRequest,
    navigation: boolean,
  ) => Effect.Effect<Answers, EvaluationFailed>;
  readonly requests: Effect.Effect<number>;
  readonly cacheHits: Effect.Effect<number>;
  readonly cacheIssues: Effect.Effect<readonly Tally[]>;
}

const cacheKey = Effect.fn("cacheKey")(function* cacheKey(
  config: EvaluatorConfig,
  request: EvaluationRequest,
) {
  const digest = yield* Digest.Digest;
  const namespace = {
    model: config.backend.model,
    provider: "openrouter",
    endpoint: config.backend.baseURL,
    protocol: "systemone-noul-1",
    policyVersion: config.policyVersion,
    parserVersion: "tree-sitter-0.27.2-python-0.25.0-go-0.25.0-rust-0.24.0-ts-7",
    promptVersion: "unit-locators-1",
  };
  const text = jsonText([CACHE_SCHEMA, namespace, request]);
  return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(text));
});

const cachedAnswers = Effect.fn("cachedAnswers")(function* cachedAnswers(
  state: State,
  key: Option.Option<string>,
  ids: readonly string[],
) {
  const cached = yield* Option.match(key, {
    onNone: () => Effect.succeed(Option.none<Answers>()),
    onSome: state.config.cache.get,
  });
  const valid = pipe(
    cached,
    Option.filter((answers) => validCached(answers, ids)),
  );
  yield* choose(
    Option.isSome(valid),
    Ref.update(state.hits, (count) => count + ONE),
    Effect.void,
  );
  return valid;
});

const evaluated = Effect.fn("evaluated")(function* evaluated(
  state: State,
  request: EvaluationRequest,
  navigation: boolean,
) {
  yield* guarded(state);
  const ids = Rec.keys(request.questions);
  const key = yield* cacheKey(state.config, request).pipe(Effect.option);
  const cached = yield* cachedAnswers(state, key, ids);
  if (Option.isSome(cached)) {
    return cached.value;
  }
  const multiple = ids.length > ONE;
  const answers = yield* attempts(state, request, {
    navigation,
    multiple,
    limit: choose(navigation && multiple, ONE, TWO),
  });
  yield* Option.match(key, {
    onNone: () => Effect.void,
    onSome: (found) => state.config.cache.put(found, answers),
  });
  return answers;
});

/** @internal */
export const makeEvaluator = Effect.fn("makeEvaluator")(function* makeEvaluator(
  config: EvaluatorConfig,
) {
  const context = yield* Effect.context<Digest.Digest>();
  const state: State = {
    config,
    requests: yield* Ref.make(NONE),
    hits: yield* Ref.make(NONE),
    cooldownUntil: yield* Ref.make(NONE),
    authenticationFailed: yield* Ref.make(false),
    semaphore: yield* Semaphore.make(MAX_CONCURRENT),
  };
  return {
    evaluate: (
      request: EvaluationRequest,
      navigation: boolean,
    ): Effect.Effect<Answers, EvaluationFailed> =>
      Effect.provideContext(evaluated(state, request, navigation), context),
    requests: Ref.get(state.requests),
    cacheHits: Ref.get(state.hits),
    cacheIssues: config.cache.issues,
  } satisfies Evaluator;
});
