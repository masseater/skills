import {
  Clock,
  Duration,
  Effect,
  Number as Num,
  Option,
  Record as Rec,
  Ref,
  Result,
  Semaphore,
  pipe,
} from "effect";

import { systemOneRequest, choose } from "#hooks/index.ts";
import type { JevBackend, SystemOneRequest } from "#hooks/index.ts";
import type { Cache } from "#jevgrep/cache.ts";
import { EvaluationFailed, FailureKinds, failure } from "#jevgrep/evaluation-failed.ts";
import type { Answers } from "#jevgrep/provider-reply.ts";
import { answersIn, providerMessage, retryAfterMs } from "#jevgrep/provider-reply.ts";
import type { EvaluationRequest } from "#jevgrep/requests.ts";

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.concurrency */
const CONCURRENCY = 32;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.max-wait-ms */
const MAX_WAIT_MS = 60_000;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.too-many */
const TOO_MANY = 429;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.timeout-status */
const TIMEOUT_STATUS = 408;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.server-first */
const SERVER_FIRST = 500;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.server-last */
const SERVER_LAST = 599;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.unauthorized */
const UNAUTHORIZED = 401;
/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.forbidden */
const FORBIDDEN = 403;

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.max-concurrent */
export const MAX_CONCURRENT = CONCURRENCY;

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.http-reply */
export interface HttpReply {
  readonly status: number;
  readonly ok: boolean;
  readonly text: string;
  readonly retryAfter: Option.Option<string>;
}

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.send-failure */
export type SendFailure = "timeout" | "network";

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.send */
export type Send = (request: SystemOneRequest) => Effect.Effect<HttpReply, SendFailure>;

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.evaluator-config */
export interface EvaluatorConfig {
  readonly backend: JevBackend;
  readonly cache: Cache;
  readonly policyVersion: string;
  readonly requestLimit: number;
  readonly send: Send;
  readonly onRequest: (body: string) => Effect.Effect<void>;
}

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.attempted */
interface Attempted {
  readonly status: Option.Option<number>;
  readonly transient: boolean;
  readonly description: string;
}

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.state */
export interface State {
  readonly config: EvaluatorConfig;
  readonly requests: Ref.Ref<number>;
  readonly hits: Ref.Ref<number>;
  readonly cooldownUntil: Ref.Ref<number>;
  readonly authenticationFailed: Ref.Ref<boolean>;
  readonly semaphore: Semaphore.Semaphore;
}

const isTransientStatus = (status: number): boolean =>
  status === TIMEOUT_STATUS ||
  status === TOO_MANY ||
  Num.between(status, { minimum: SERVER_FIRST, maximum: SERVER_LAST });

const replyFailure = (reply: HttpReply, apiKey: string): Attempted => ({
  status: Option.some(reply.status),
  transient: isTransientStatus(reply.status),
  description: Option.match(providerMessage(reply.text, apiKey), {
    onNone: () => `HTTP ${String(reply.status)}`,
    onSome: (message) => `HTTP ${String(reply.status)}: ${message}`,
  }),
});

const sendFailure = (kind: SendFailure): Attempted => ({
  status: Option.none(),
  transient: true,
  description: choose(
    kind === "timeout",
    "Request timed out after 15000 ms",
    "Network request failed (connection unavailable or reset)",
  ),
});

const INVALID: Attempted = {
  status: Option.none(),
  transient: false,
  description: "Invalid or incomplete provider response",
};

const waitForCooldown = Effect.fn("waitForCooldown")(function* waitForCooldown(state: State) {
  let wait = (yield* Ref.get(state.cooldownUntil)) - (yield* Clock.currentTimeMillis);
  while (wait > NONE) {
    yield* Effect.sleep(Duration.millis(Math.min(MAX_WAIT_MS, wait)));
    wait = (yield* Ref.get(state.cooldownUntil)) - (yield* Clock.currentTimeMillis);
  }
});

const noted429 = Effect.fn("noted429")(function* noted429(state: State, reply: HttpReply) {
  const now = yield* Clock.currentTimeMillis;
  const until = now + retryAfterMs(reply.retryAfter, now);
  yield* Ref.update(state.cooldownUntil, (before) => Math.max(before, until));
});

const outgoingOf = (backend: JevBackend, request: EvaluationRequest): SystemOneRequest => {
  const questions = pipe(
    request.questions,
    Rec.map((instructions) => ({ type: "noul", instructions })),
  );
  return systemOneRequest(backend, request.state, questions);
};

const sendOnce = Effect.fn("sendOnce")(function* sendOnce(
  state: State,
  request: EvaluationRequest,
) {
  const { backend } = state.config;
  const outgoing = outgoingOf(backend, request);
  yield* Ref.update(state.requests, (count) => count + ONE);
  yield* state.config.onRequest(outgoing.body);
  const reply = yield* state.config.send(outgoing).pipe(Effect.mapError(sendFailure));
  if (reply.status === TOO_MANY) {
    yield* noted429(state, reply);
  }
  if (!reply.ok) {
    return yield* Effect.fail(replyFailure(reply, backend.apiKey));
  }
  return yield* Effect.fromOption(answersIn(reply.text, Rec.keys(request.questions))).pipe(
    Effect.mapError(() => INVALID),
  );
});

/** @hime5 cc-jev-pruner.jevgrep-evaluator-attempts.plan */
export interface Plan {
  readonly navigation: boolean;
  readonly multiple: boolean;
  readonly limit: number;
}

export const guarded = Effect.fn("guarded")(function* guarded(state: State) {
  const failed = yield* Ref.get(state.authenticationFailed);
  const sent = yield* Ref.get(state.requests);
  yield* choose<Effect.Effect<void, EvaluationFailed>>(
    failed,
    Effect.fail(
      failure(FailureKinds.enums.authentication, "Jev evaluation failed: authentication"),
    ),
    Effect.void,
  );
  yield* choose<Effect.Effect<void, EvaluationFailed>>(
    sent >= state.config.requestLimit,
    Effect.fail(failure(FailureKinds.enums.requestLimit, "Jev evaluation failed: request-limit")),
    Effect.void,
  );
});

const isAuthentication = (status: Option.Option<number>): boolean =>
  Option.exists(status, (code) => code === UNAUTHORIZED || code === FORBIDDEN);

const failedProvider = (plan: Plan, attempted: Attempted): EvaluationFailed =>
  EvaluationFailed.make({
    kind: FailureKinds.enums.provider,
    splitEligible:
      plan.navigation &&
      plan.multiple &&
      attempted.transient &&
      !Option.contains(attempted.status, TOO_MANY),
    message: `${attempted.description} (max concurrent requests: ${String(CONCURRENCY)})`,
  });

const retryPlan = (plan: Plan, attempted: Attempted): Plan => ({
  ...plan,
  limit: choose(
    plan.navigation && Option.contains(attempted.status, TOO_MANY),
    Math.max(plan.limit, TWO),
    plan.limit,
  ),
});

const afterFailure = Effect.fn("afterFailure")(function* afterFailure(
  state: State,
  plan: Plan,
  attempted: Attempted,
) {
  if (isAuthentication(attempted.status)) {
    yield* Ref.set(state.authenticationFailed, true);
    return yield* failure(FailureKinds.enums.authentication, attempted.description);
  }
  yield* guarded(state);
  return retryPlan(plan, attempted);
});

export const attempts = (
  state: State,
  request: EvaluationRequest,
  plan: Plan,
): Effect.Effect<Answers, EvaluationFailed> =>
  Effect.gen(function* attemptsLoop() {
    let current = plan;
    for (let attempt = NONE; attempt < current.limit; attempt += ONE) {
      yield* guarded(state);
      const outcome = yield* waitForCooldown(state).pipe(
        Effect.andThen(sendOnce(state, request)),
        Semaphore.withPermit(state.semaphore),
        Effect.result,
      );
      if (Result.isSuccess(outcome)) {
        return outcome.success;
      }
      current = yield* afterFailure(state, current, outcome.failure);
      if ((current.navigation && !outcome.failure.transient) || attempt + ONE >= current.limit) {
        return yield* failedProvider(current, outcome.failure);
      }
    }
    return yield* failure(FailureKinds.enums.provider, "Jev evaluation failed: provider");
  });
