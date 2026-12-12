import type { Engine } from "./engine.js";
import type { Ask, JevFailed } from "./jev.js";
import { assemble } from "./output-assemble.js";
import { answeredBy, planned, shrinkingOf, unscoredFits } from "./output-plan.js";
import type { Attempt, Planned, TrimFailure } from "./output-plan.js";
import { prepare } from "./output-prepare.js";
import type { Prepared } from "./output-prepare.js";
import { limitedAsk, scoredOf } from "./output-scores.js";
import { untrimmed } from "./output-types.js";
import type { TrimInput, TrimOptions, TrimResult } from "./output-types.js";
import { Array as Arr, Effect, Ref, Result, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-trim.min-retry-state-tokens */
const MIN_RETRY_STATE_TOKENS = 2000;
/** @hime5 cc-jev-pruner.hooks-output-trim.retries */
const RETRIES = 2;
/** @hime5 cc-jev-pruner.hooks-output-trim.half */
const HALF = 2;
/** @hime5 cc-jev-pruner.hooks-output-trim.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-trim.one */
const ONE = 1;

export type { TrimFailure } from "./output-plan.js";

const assembled = Effect.fn("assembled")(function* assembled(
  attempt: Attempt,
  prepared: Prepared,
  plan: Planned,
) {
  const { input, options, budget } = attempt;
  const ask = limitedAsk(attempt.ask, budget);
  const answered = yield* answeredBy(ask, plan.requests);
  const scored = yield* scoredOf(prepared.chunks, plan.requests, answered);
  const shrinking = shrinkingOf(options, prepared, { histories: plan.histories, ask });
  const maxChars = Math.max(NONE, options.maxChars);
  return yield* assemble({
    input,
    chunks: prepared.chunks,
    ...scored,
    maxChars,
    shrinking,
    budget,
  });
});

const scoreAndAssemble = Effect.fn("scoreAndAssemble")(function* scoreAndAssemble(
  attempt: Attempt,
  prepared: Prepared,
) {
  const plan = yield* planned(attempt, prepared);
  const keep = { output: attempt.input.output, chunks: prepared.chunks.length, scores: [] };
  if (Arr.isReadonlyArrayEmpty(plan.requests)) {
    return untrimmed("no_scoring_capacity", keep);
  }
  if (!unscoredFits(attempt, prepared, plan.requests)) {
    return untrimmed("budget_unfit", keep);
  }
  return yield* assembled(attempt, prepared, plan);
});

const retryable = (failure: JevFailed, attempt: Attempt, remaining: number): boolean =>
  Str.includes("max_tokens_exceeded")(failure.reason) &&
  attempt.options.maxStateTokens >= MIN_RETRY_STATE_TOKENS &&
  remaining > NONE;

const trimAttempt = (
  attempt: Attempt,
  retries: number,
): Effect.Effect<TrimResult, TrimFailure, Engine> => {
  const prepared = prepare(attempt.input, attempt.options);
  if (Result.isFailure(prepared)) {
    return Effect.succeed(prepared.failure);
  }
  const retry = (
    error: JevFailed,
    remaining: number,
  ): Effect.Effect<TrimResult, TrimFailure, Engine> => {
    if (retries === NONE || !retryable(error, attempt, remaining)) {
      return Effect.fail(error);
    }
    const maxStateTokens = Math.floor(attempt.options.maxStateTokens / HALF);
    return trimAttempt(
      { ...attempt, options: { ...attempt.options, maxStateTokens } },
      retries - ONE,
    );
  };
  return pipe(
    scoreAndAssemble(attempt, prepared.success),
    Effect.catchTag("JevFailed", (failure) =>
      attempt.budget.pipe(
        Ref.get,
        Effect.flatMap((remaining) => retry(failure, remaining)),
      ),
    ),
  );
};

export const trimOutput = Effect.fn("trimOutput")(function* trimOutput(
  input: TrimInput,
  ask: Ask,
  options: TrimOptions,
) {
  const budget = yield* Ref.make(ONE + Math.max(NONE, Math.floor(options.maxScoringRequests)));
  return yield* trimAttempt({ input, options, ask, budget }, RETRIES);
});
