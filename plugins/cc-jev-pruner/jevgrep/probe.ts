import { Array as Arr, Effect, Option, Order, Record as Rec, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import type { Evidence } from "#jevgrep/requests.ts";
import { noteAll, issue, progressOf, snapshotAt, updated } from "#jevgrep/retrieval-state.ts";
import type { Progress, Retrieval } from "#jevgrep/retrieval-state.ts";
import { SOURCE_CONFIDENCE_BOUNDARY } from "#jevgrep/selection-file.ts";
import { probeLimit, unfitForProbe } from "#jevgrep/selection-units.ts";
import { selectFile } from "#jevgrep/selection.ts";
import type { SelectionResult } from "#jevgrep/selection.ts";
import { MAX_PARSE_BYTES } from "#jevgrep/source.ts";
import { byteLength } from "#jevgrep/text.ts";
import type { Candidate, FileEvidence, Snapshot } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-probe.max-probes */
const MAX_PROBES = 4;
/** @hime5 cc-jev-pruner.jevgrep-probe.weak-score-ceiling */
export const WEAK_SCORE_CEILING = 0.6;

/** @hime5 cc-jev-pruner.jevgrep-probe.scored */
export interface Scored {
  readonly path: string;
  readonly score: number;
}

/** @hime5 cc-jev-pruner.jevgrep-probe.source-ask */
export interface SourceAsk {
  readonly snapshot: Snapshot;
  readonly score: number;
  readonly previous: Option.Option<FileEvidence>;
  readonly evidence: Option.Option<readonly Evidence[]>;
}

export const selectSource = Effect.fn("selectSource")(function* selectSource(
  retrieval: Retrieval,
  ask: SourceAsk,
) {
  if (byteLength(ask.snapshot.source) > MAX_PARSE_BYTES) {
    yield* issue(retrieval, "source_inspection_limit");
    return Option.none<SelectionResult>();
  }
  const selection = yield* selectFile({ ...ask, query: retrieval.query }, retrieval.evaluator);
  yield* noteAll(
    retrieval,
    pipe(
      selection.issues,
      Arr.map((tally) => ({ ...tally, message: selection.providerFailure })),
    ),
  );
  return Option.some(selection);
});

export const byScore: Order.Order<Scored> = Order.combineAll([
  Order.flip(Order.mapInput(Order.Number, (scored: Scored) => scored.score)),
  Order.mapInput(Order.String, (scored: Scored) => scored.path),
]);

export const sortedCandidates = (
  candidates: Readonly<Record<string, Candidate>>,
): readonly Candidate[] => pipe(Rec.values(candidates), Arr.sortBy(byScore));

const pickable =
  (progress: Progress, final: boolean) =>
  (scored: Scored): boolean => {
    const limit = probeLimit(final);
    const tried = choose(
      final,
      Rec.has(progress.firstSelections, scored.path),
      Rec.has(progress.probes, scored.path),
    );
    return (
      scored.score >= WEAK_SCORE_CEILING &&
      !tried &&
      pipe(
        Rec.get(progress.previews, scored.path),
        Option.exists((preview) => preview.sizeBytes <= limit),
      )
    );
  };

const pick = (
  progress: Progress,
  choices: readonly Scored[],
  final: boolean,
): Option.Option<Scored> => {
  const available: readonly Scored[] = choose<readonly Scored[]>(
    final,
    Arr.sortBy(byScore)([...choices, ...Rec.values(progress.candidates)]),
    choices,
  );
  return pipe(available, Arr.findFirst(pickable(progress, final)));
};

const blocked = (progress: Progress, final: boolean): boolean =>
  progress.confidentSeen || progress.stopped || (!final && Rec.size(progress.probes) >= MAX_PROBES);

const probed = Effect.fn("probed")(function* probed(
  retrieval: Retrieval,
  scored: Scored,
  final: boolean,
) {
  yield* updated(retrieval, (progress) => ({
    ...progress,
    probes: { ...progress.probes, [scored.path]: true },
  }));
  const snapshot = yield* snapshotAt(retrieval, scored.path);
  if (Option.isNone(snapshot) || (yield* unfitForProbe(snapshot.value, final))) {
    return;
  }
  const selection = yield* selectSource(retrieval, {
    snapshot: snapshot.value,
    score: scored.score,
    previous: Option.none(),
    evidence: Option.none(),
  });
  yield* Option.match(selection, {
    onNone: () => Effect.void,
    onSome: (found) =>
      updated(retrieval, (progress) => ({
        ...progress,
        firstSelections: { ...progress.firstSelections, [scored.path]: found },
        confidentSeen:
          progress.confidentSeen ||
          (!Arr.isReadonlyArrayNonEmpty(found.issues) &&
            pipe(
              found.file.sourceDecisions,
              Arr.some((decision) => decision.score > SOURCE_CONFIDENCE_BOUNDARY),
            )),
      })),
  });
});

export const confirmSource = Effect.fn("confirmSource")(function* confirmSource(
  retrieval: Retrieval,
  choices: readonly Scored[],
  final: boolean,
) {
  const progress = yield* progressOf(retrieval);
  if (blocked(progress, final)) {
    return;
  }
  yield* Option.match(pick(progress, choices, final), {
    onNone: () => Effect.void,
    onSome: (scored) => probed(retrieval, scored, final),
  });
});
