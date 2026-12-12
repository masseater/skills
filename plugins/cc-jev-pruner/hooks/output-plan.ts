import { splitHistory } from "./bash-history-split.js";
import type { FragmentTooLarge } from "./bash-history-split.js";
import type { OutputHistoryEntry } from "./bash-history.js";
import type { Engine } from "./engine.js";
import type { Answers, Ask, JevFailed } from "./jev.js";
import { historyTokens } from "./output-prepare.js";
import type { Prepared } from "./output-prepare.js";
import { renderOutput } from "./output-render.js";
import { questionsOf, scoringRequests } from "./output-requests.js";
import type { OutputQuestionsUnfit, ScoringRequest } from "./output-requests.js";
import type { Shrinking } from "./output-shrink.js";
import type { TrimInput, TrimOptions } from "./output-types.js";
import { Array as Arr, Effect, Ref, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-plan.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-plan.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-output-plan.trim-failure */
export type TrimFailure = JevFailed | OutputQuestionsUnfit | FragmentTooLarge;

/** @hime5 cc-jev-pruner.hooks-output-plan.attempt */
export interface Attempt {
  readonly input: TrimInput;
  readonly options: TrimOptions;
  readonly ask: Ask;
  readonly budget: Ref.Ref<number>;
}

export const unscoredFits = (
  attempt: Attempt,
  prepared: Prepared,
  requests: readonly ScoringRequest[],
): boolean => {
  if (attempt.options.maxChars <= NONE) {
    return true;
  }
  const covered = new Set(
    pipe(
      requests,
      Arr.flatMap((request) => request.batch),
    ),
  );
  const unscored = pipe(
    prepared.chunks,
    Arr.flatMap((chunk, index) => Arr.filter([index], () => !covered.has(chunk))),
  );
  const text = renderOutput({
    chunks: prepared.chunks,
    kept: new Set(unscored),
    shrunk: new Map(),
    compact: attempt.options.compactMarkers,
    fullOutputPath: attempt.input.fullOutputPath,
  });
  return Str.length(text) <= attempt.options.maxChars;
};

/** @hime5 cc-jev-pruner.hooks-output-plan.planned */
export interface Planned {
  readonly histories: readonly (readonly OutputHistoryEntry[])[];
  readonly requests: readonly ScoringRequest[];
}

export const planned = Effect.fn("planned")(function* planned(
  attempt: Attempt,
  prepared: Prepared,
) {
  const { input, options, budget } = attempt;
  const split = yield* splitHistory(
    input.messages,
    historyTokens(prepared, options.maxStateTokens),
  );
  const histories = Arr.takeRight(split, ONE);
  const remaining = yield* Ref.get(budget);
  const all = yield* scoringRequests(
    { scoring: prepared.scoring, chunks: prepared.chunks, maxStateTokens: options.maxStateTokens },
    histories,
  );
  return { histories, requests: Arr.take(all, remaining) } satisfies Planned;
});

export const answeredBy = (
  ask: Ask,
  requests: readonly ScoringRequest[],
): Effect.Effect<readonly Answers[], JevFailed, Engine> => {
  const pending = pipe(
    requests,
    Arr.map((request) => ask(request.state, questionsOf(request.batch))),
  );
  return Effect.flatMap(
    Effect.all(pending, { concurrency: "unbounded", mode: "result" }),
    (settled) =>
      Effect.all(
        pipe(
          settled,
          Arr.map((result) => Effect.fromResult(result)),
        ),
        { concurrency: 1 },
      ),
  );
};

export const shrinkingOf = (
  options: TrimOptions,
  prepared: Prepared,
  asking: Pick<Shrinking, "histories" | "ask">,
): Shrinking => ({
  ...asking,
  scoring: prepared.scoring,
  keepThreshold: options.keepThreshold,
  maxStateTokens: options.maxStateTokens,
  compact: options.compactMarkers,
});
