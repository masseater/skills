import { Array as Arr, Effect, Option, Record as Rec, Ref, pipe } from "effect";

import { batchesWhile } from "#jevgrep/batches.ts";
import type { Batch } from "#jevgrep/batches.ts";
import { WEAK_SCORE_CEILING, confirmSource } from "#jevgrep/probe.ts";
import { NAVIGATION_BYTE_BUDGET } from "#jevgrep/render.ts";
import { navigationRequest, requestBytes } from "#jevgrep/requests.ts";
import type { NavigationItem, RelationAnchor } from "#jevgrep/requests.ts";
import { failedWith, issue, progressOf, updated } from "#jevgrep/retrieval-state.ts";
import type { Progress, Retrieval } from "#jevgrep/retrieval-state.ts";
import type { Parsers } from "#jevgrep/tree.ts";
import type { TypeScriptParser } from "#jevgrep/typescript-parser.ts";

/** @hime5 cc-jev-pruner.jevgrep-scoring.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-scoring.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-scoring.half */
const HALF = 2;
/** @hime5 cc-jev-pruner.jevgrep-scoring.max-request-bytes */
const MAX_REQUEST_BYTES = 38_000;
/** @hime5 cc-jev-pruner.jevgrep-scoring.batch-items */
const BATCH_ITEMS = 128;
/** @hime5 cc-jev-pruner.jevgrep-scoring.workers */
const WORKERS = 32;
/** @hime5 cc-jev-pruner.jevgrep-scoring.relevance-boundary */
export const RELEVANCE_BOUNDARY = 0.5;
/** @hime5 cc-jev-pruner.jevgrep-scoring.min-positive-scores */
export const MIN_POSITIVE_SCORES = 32;

/** @hime5 cc-jev-pruner.jevgrep-scoring.scored-item */
export interface ScoredItem {
  readonly item: NavigationItem;
  readonly score: number;
}

/** @hime5 cc-jev-pruner.jevgrep-scoring.outcome */
type Outcome =
  | { readonly kind: "scored"; readonly results: readonly ScoredItem[] }
  | { readonly kind: "paused"; readonly group: Batch<NavigationItem> }
  | { readonly kind: "split"; readonly parts: readonly Batch<NavigationItem>[] }
  | { readonly kind: "skipped" };

/** @hime5 cc-jev-pruner.jevgrep-scoring.scoring */
export interface Scoring {
  readonly retrieval: Retrieval;
  readonly anchor: Option.Option<RelationAnchor>;
}

const bytesFor = (scoring: Scoring, items: readonly NavigationItem[]): number =>
  requestBytes(navigationRequest(scoring.retrieval.query, items, scoring.anchor));

export const fitsAlone = (scoring: Scoring, item: NavigationItem): boolean =>
  bytesFor(scoring, [item]) <= MAX_REQUEST_BYTES;

const admitBytes = (progress: Progress, bytes: number): readonly [boolean, Progress] => {
  const over =
    !progress.confidentSeen &&
    progress.positiveScores >= MIN_POSITIVE_SCORES &&
    progress.navigationBytes + bytes > NAVIGATION_BYTE_BUDGET;
  if (over) {
    return [false, progress];
  }
  return [true, { ...progress, navigationBytes: progress.navigationBytes + bytes }];
};

const counted =
  (results: readonly ScoredItem[]) =>
  (progress: Progress): Progress => ({
    ...progress,
    strongSeen:
      progress.strongSeen ||
      pipe(
        results,
        Arr.some((result) => result.score >= WEAK_SCORE_CEILING),
      ),
    positiveScores:
      progress.positiveScores +
      pipe(
        results,
        Arr.filter((result) => result.score > RELEVANCE_BOUNDARY),
      ).length,
  });

const choicesOf = (results: readonly ScoredItem[]): readonly { path: string; score: number }[] =>
  pipe(
    results,
    Arr.filter((result) => result.item.kind === "file"),
    Arr.map((result) => ({ path: result.item.path, score: result.score })),
  );

const halves = (group: Batch<NavigationItem>): readonly Batch<NavigationItem>[] => {
  const [left, right] = Arr.splitAt(group, Math.ceil(group.length / HALF));
  return pipe(
    [left, right],
    Arr.map(Option.liftPredicate(Arr.isReadonlyArrayNonEmpty<NavigationItem>)),
    Arr.getSomes,
  );
};

const evaluated = (
  scoring: Scoring,
  group: Batch<NavigationItem>,
): Effect.Effect<Outcome, never, Parsers | TypeScriptParser> => {
  const { retrieval } = scoring;
  const request = navigationRequest(retrieval.query, group, scoring.anchor);
  return retrieval.evaluator.evaluate(request, true).pipe(
    Effect.map((answers) =>
      pipe(
        group,
        Arr.map((item, index) => ({
          item,
          score: Option.getOrElse(Rec.get(answers, `q${String(index)}`), () => NONE),
        })),
      ),
    ),
    Effect.tap((results) => updated(retrieval, counted(results))),
    Effect.tap((results) => confirmSource(retrieval, choicesOf(results), false)),
    Effect.map((results): Outcome => ({ kind: "scored", results })),
    Effect.catchTag("EvaluationFailed", (failure) => {
      if (failure.splitEligible && group.length > ONE) {
        return Effect.succeed<Outcome>({ kind: "split", parts: halves(group) });
      }
      return failedWith(retrieval, failure).pipe(Effect.as<Outcome>({ kind: "skipped" }));
    }),
  );
};

const scoreGroup = Effect.fn("scoreGroup")(function* scoreGroup(
  scoring: Scoring,
  group: Batch<NavigationItem>,
) {
  if ((yield* progressOf(scoring.retrieval)).stopped) {
    return { kind: "skipped" } satisfies Outcome;
  }
  const bytes = bytesFor(scoring, group);
  const admitted = yield* Ref.modify(scoring.retrieval.progress, (progress) =>
    admitBytes(progress, bytes),
  );
  if (!admitted) {
    return { kind: "paused", group } satisfies Outcome;
  }
  return yield* evaluated(scoring, group);
});

const batchesFor = Effect.fn("batchesFor")(function* batchesFor(
  scoring: Scoring,
  items: readonly NavigationItem[],
) {
  const fitting = pipe(
    items,
    Arr.filter((item) => fitsAlone(scoring, item)),
  );
  const oversized = pipe(
    items,
    Arr.filter((item) => !fitsAlone(scoring, item)),
  );
  yield* Effect.forEach(oversized, () => issue(scoring.retrieval, "request-size"), {
    concurrency: 1,
    discard: true,
  });
  return batchesWhile(
    fitting,
    (batch, item) =>
      batch.length < BATCH_ITEMS && bytesFor(scoring, [...batch, item]) <= MAX_REQUEST_BYTES,
  );
});

const outcomesOf = <Kind extends Outcome["kind"]>(
  outcomes: readonly Outcome[],
  kind: Kind,
): readonly Extract<Outcome, { readonly kind: Kind }>[] =>
  pipe(
    outcomes,
    Arr.filter(
      (outcome): outcome is Extract<Outcome, { readonly kind: Kind }> => outcome.kind === kind,
    ),
  );

const afterPause = Effect.fn("afterPause")(function* afterPause(
  retrieval: Retrieval,
  results: readonly ScoredItem[],
) {
  yield* confirmSource(retrieval, choicesOf(results), true);
  if (!(yield* progressOf(retrieval)).confidentSeen) {
    yield* issue(retrieval, "low_confidence_budget");
    yield* updated(retrieval, (progress) => ({ ...progress, stopped: true }));
  }
});

/** @hime5 cc-jev-pruner.jevgrep-scoring.round */
interface Round {
  readonly results: readonly ScoredItem[];
  readonly paused: readonly Batch<NavigationItem>[];
  readonly next: readonly Batch<NavigationItem>[];
}

const round = Effect.fn("round")(function* round(
  scoring: Scoring,
  queue: readonly Batch<NavigationItem>[],
) {
  const outcomes = yield* Effect.forEach(queue, (group) => scoreGroup(scoring, group), {
    concurrency: WORKERS,
  });
  const paused = pipe(
    outcomesOf(outcomes, "paused"),
    Arr.map((outcome) => outcome.group),
  );
  const parts = pipe(
    outcomesOf(outcomes, "split"),
    Arr.flatMap((outcome) => outcome.parts),
  );
  return {
    results: pipe(
      outcomesOf(outcomes, "scored"),
      Arr.flatMap((outcome) => outcome.results),
    ),
    paused,
    next: [...paused, ...parts],
  } satisfies Round;
});

export const score = Effect.fn("score")(function* score(
  retrieval: Retrieval,
  items: readonly NavigationItem[],
  anchor: Option.Option<RelationAnchor>,
) {
  const scoring = { retrieval, anchor };
  let queue = yield* batchesFor(scoring, items);
  const results: ScoredItem[] = [];
  while (Arr.isReadonlyArrayNonEmpty(queue)) {
    const done = yield* round(scoring, queue);
    results.push(...done.results);
    if (Arr.isReadonlyArrayNonEmpty(done.paused)) {
      yield* afterPause(retrieval, results);
    }
    queue = done.next;
  }
  return results;
});
