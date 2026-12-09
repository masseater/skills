import { Array as Arr, Effect, Option, Record as Rec, Ref, pipe } from "effect";

import { jsonText, choose } from "#hooks/index.ts";
import { selectSource } from "#jevgrep/probe.ts";
import type { Evidence } from "#jevgrep/requests.ts";
import { progressOf, snapshotAt } from "#jevgrep/retrieval-state.ts";
import type { Progress, Retrieval } from "#jevgrep/retrieval-state.ts";
import type { SelectionResult } from "#jevgrep/selection.ts";
import { byteLength } from "#jevgrep/text.ts";
import { emptyEvidence } from "#jevgrep/types.ts";
import type { Candidate, FileEvidence } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-final-select.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-final-select.workers */
const WORKERS = 32;
/** @hime5 cc-jev-pruner.jevgrep-final-select.max-evidence-bytes */
const MAX_EVIDENCE_BYTES = 64_000;

/** @hime5 cc-jev-pruner.jevgrep-final-select.assessment */
export interface Assessment {
  readonly labels: readonly string[];
  readonly priority: number;
}

/** @hime5 cc-jev-pruner.jevgrep-final-select.final */
export interface Final {
  readonly files: Readonly<Record<string, FileEvidence>>;
  readonly selectedPaths: Readonly<Record<string, true>>;
  readonly assessments: Readonly<Record<string, Assessment>>;
}

/** @hime5 cc-jev-pruner.jevgrep-final-select.stage */
export interface Stage {
  readonly retrieval: Retrieval;
  readonly ordered: readonly Candidate[];
  readonly final: Ref.Ref<Final>;
}

const firstFor = (progress: Progress, candidate: Candidate): Option.Option<SelectionResult> =>
  pipe(
    Rec.get(progress.firstSelections, candidate.path),
    Option.filter((selection) => selection.file.contentHash === candidate.contentHash),
  );

export const initialFiles = (
  progress: Progress,
  ordered: readonly Candidate[],
): Readonly<Record<string, FileEvidence>> =>
  Rec.fromEntries(
    pipe(
      ordered,
      Arr.map((candidate) => {
        const file = Option.match(firstFor(progress, candidate), {
          onNone: () => emptyEvidence(candidate),
          onSome: (selection) => ({ ...selection.file, score: candidate.score }),
        });
        return [candidate.path, file] as const;
      }),
    ),
  );

const stored = (
  stage: Stage,
  candidate: Candidate,
  selection: SelectionResult,
): Effect.Effect<void> =>
  Ref.update(stage.final, (final) => ({
    ...final,
    files: { ...final.files, [candidate.path]: { ...selection.file, score: candidate.score } },
    selectedPaths: { ...final.selectedPaths, [candidate.path]: true as const },
  }));

const selectCandidate = Effect.fn("selectCandidate")(function* selectCandidate(
  stage: Stage,
  candidate: Candidate,
  evidence: Option.Option<readonly Evidence[]>,
) {
  const snapshot = yield* snapshotAt(stage.retrieval, candidate.path);
  const progress = yield* progressOf(stage.retrieval);
  if (Option.isNone(snapshot) || progress.stopped) {
    return;
  }
  const prior = firstFor(progress, candidate);
  const final = yield* Ref.get(stage.final);
  const selection = yield* choose(
    Option.isNone(evidence) && Option.isSome(prior),
    Effect.succeed(prior),
    selectSource(stage.retrieval, {
      snapshot: snapshot.value,
      score: candidate.score,
      previous: Rec.get(final.files, candidate.path),
      evidence,
    }),
  );
  yield* Option.match(selection, {
    onNone: () => Effect.void,
    onSome: (found) => stored(stage, candidate, found),
  });
});

const selectAll = Effect.fn("selectAll")(function* selectAll(
  stage: Stage,
  evidence: Option.Option<readonly Evidence[]>,
) {
  yield* Effect.forEach(stage.ordered, (candidate) => selectCandidate(stage, candidate, evidence), {
    concurrency: choose(Option.isSome(evidence), ONE, WORKERS),
    discard: true,
  });
});

const evidenceOf = (stage: Stage, final: Final): readonly Evidence[] =>
  pipe(
    stage.ordered,
    Arr.filter((candidate) => Rec.has(final.selectedPaths, candidate.path)),
    Arr.flatMap((candidate) =>
      pipe(
        Option.toArray(Rec.get(final.files, candidate.path)),
        Arr.flatMap((file) => file.excerpts),
        Arr.map((excerpt) => ({
          path: candidate.path,
          startLine: excerpt.range.startLine,
          endLine: excerpt.range.endLine,
          source: excerpt.source,
        })),
      ),
    ),
  );

export const selectEvidence = Effect.fn("selectEvidence")(function* selectEvidence(stage: Stage) {
  yield* selectAll(stage, Option.none());
  const final = yield* Ref.get(stage.final);
  const progress = yield* progressOf(stage.retrieval);
  const evidence = evidenceOf(stage, final);
  const usable =
    Arr.isReadonlyArrayNonEmpty(evidence) &&
    byteLength(jsonText(evidence)) <= MAX_EVIDENCE_BYTES &&
    !progress.stopped;
  if (usable) {
    yield* selectAll(stage, Option.some(evidence));
  }
});
