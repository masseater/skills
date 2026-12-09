import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import { isPartial, rangeForSpan, spanForRange } from "#jevgrep/evidence-text.ts";
import { excerptsFor, presentationFor } from "#jevgrep/excerpts.ts";
import type { ExcerptSource } from "#jevgrep/excerpts.ts";
import { neighborhoodOf } from "#jevgrep/python-source.ts";
import type { FileAsk, Run } from "#jevgrep/selection-run.ts";
import type { Inspection } from "#jevgrep/source.ts";
import { intersection, mergeSpans } from "#jevgrep/spans.ts";
import type { SourceText } from "#jevgrep/text.ts";
import type { ByteSpan, EvidenceRange, FileEvidence, Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-selection-file.source-confidence-boundary */
export const SOURCE_CONFIDENCE_BOUNDARY = 0.7;

/** @hime5 cc-jev-pruner.jevgrep-selection-file.finished */
export interface Finished {
  readonly ask: FileAsk;
  readonly text: SourceText;
  readonly inspection: Inspection;
  readonly run: Run;
}

const rangesOf = (text: SourceText, spans: readonly ByteSpan[]): readonly EvidenceRange[] =>
  pipe(
    spans,
    Arr.map((span) => rangeForSpan(text, span)),
  );

const wholeRangesOf = (finished: Finished): readonly Range[] => [
  ...finished.run.selection.coordinates,
  ...pipe(
    rangesOf(finished.text, mergeSpans(finished.run.selection.context)),
    Arr.filter((range) => !isPartial(range)),
  ),
];

const partialContextOf = (finished: Finished): readonly ByteSpan[] =>
  pipe(
    mergeSpans(finished.run.selection.context),
    Arr.filter((span) => isPartial(rangeForSpan(finished.text, span))),
  );

const displayedOf = (finished: Finished, chosen: readonly ByteSpan[]): readonly ByteSpan[] =>
  mergeSpans(
    pipe(
      Rec.values(finished.run.selection.decisions),
      Arr.filter((decision) => decision.score > SOURCE_CONFIDENCE_BOUNDARY),
      Arr.map((decision) => spanForRange(finished.text, decision.range)),
      Arr.flatMap((span) =>
        pipe(
          chosen,
          Arr.flatMap((picked) => Option.toArray(intersection(span, picked))),
        ),
      ),
    ),
  );

const neighborsOf = (
  finished: Finished,
  ranges: readonly Range[],
): ReturnType<typeof neighborhoodOf> =>
  choose(
    Arr.isReadonlyArrayNonEmpty(ranges),
    neighborhoodOf(finished.ask.snapshot, ranges),
    Effect.succeed([]),
  );

const presentations = (
  finished: Finished,
  source: ExcerptSource,
): Pick<
  FileEvidence,
  "presentationExcerpts" | "selectedPresentationExcerpts" | "presentationSelected"
> => {
  const displayed = displayedOf(finished, source.chosen);
  const { units } = finished.inspection;
  return {
    presentationExcerpts: Option.some(presentationFor(source, units, displayed).excerpts),
    selectedPresentationExcerpts: Option.some(
      presentationFor(source, units, source.chosen).excerpts,
    ),
    presentationSelected: Option.some(rangesOf(finished.text, displayed)),
  };
};

export const fileOf = Effect.fn("fileOf")(function* fileOf(finished: Finished) {
  const { ask, text, run } = finished;
  const chosen = mergeSpans(run.selection.selected);
  const wholeRanges = wholeRangesOf(finished);
  const neighborhood = yield* neighborsOf(finished, wholeRanges);
  const source: ExcerptSource = { text, comments: finished.inspection.comments, chosen };
  const expanded = excerptsFor(
    source,
    [...wholeRanges, ...neighborhood],
    partialContextOf(finished),
  );
  return {
    path: ask.snapshot.path,
    contentHash: ask.snapshot.contentHash,
    score: ask.score,
    priority: Option.none(),
    roles: Option.match(ask.previous, { onNone: () => [], onSome: (file) => file.roles }),
    leads: Rec.values(run.selection.leads),
    selected: rangesOf(text, chosen),
    rendered: expanded.rendered,
    excerpts: expanded.excerpts,
    ...presentations(finished, source),
    sourceDecisions: Rec.values(run.selection.decisions),
    callLeads: [],
    sourceOmitted: false,
  } satisfies FileEvidence;
});
