import { JevFailed, noulOf } from "./jev.js";
import type { Answers, Ask } from "./jev.js";
import type { OutputChunk } from "./output-chunks.js";
import type { ScoringRequest } from "./output-requests.js";
import { Array as Arr, Effect, Ref, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-scores.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-scores.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-output-scores.budget-exhausted */
const BUDGET_EXHAUSTED = JevFailed.make({ reason: "Jev request budget exhausted" });

const takeRequest = (remaining: number): readonly [boolean, number] => {
  if (remaining === NONE) {
    return [false, NONE];
  }
  return [true, remaining - ONE];
};

export const limitedAsk =
  (ask: Ask, budget: Ref.Ref<number>): Ask =>
  (state, questions) =>
    budget.pipe(
      Ref.modify((remaining) => takeRequest(remaining)),
      Effect.flatMap((allowed) => {
        if (allowed) {
          return ask(state, questions);
        }
        return Effect.fail(BUDGET_EXHAUSTED);
      }),
    );

/** @hime5 cc-jev-pruner.hooks-output-scores.scored */
export interface Scored {
  readonly scores: readonly number[];
  readonly omitted: ReadonlySet<number>;
}

export const scoredOf = Effect.fn("scoredOf")(function* scoredOf(
  chunks: readonly OutputChunk[],
  requests: readonly ScoringRequest[],
  answered: readonly Answers[],
) {
  const scores = new Map<number, number>();
  for (const [offset, request] of requests.entries()) {
    const answers = Arr.getUnsafe(answered, offset);
    for (const chunk of request.batch) {
      const index = chunks.indexOf(chunk);
      const score = yield* noulOf(answers, chunk.id);
      scores.set(index, Math.max(scores.get(index) ?? NONE, score));
    }
  }
  const all = Arr.range(NONE, chunks.length - ONE);
  const omitted = pipe(
    all,
    Arr.filter((index) => !scores.has(index)),
  );
  return {
    scores: pipe(
      all,
      Arr.map((index) => scores.get(index) ?? NONE),
    ),
    omitted: new Set(omitted),
  } satisfies Scored;
});
