import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import { isPartialLine, rangeForSpan, spanForRange } from "#jevgrep/evidence-text.ts";
import type { Answers } from "#jevgrep/provider-reply.ts";
import { withoutSpan } from "#jevgrep/spans.ts";
import type { SourceText } from "#jevgrep/text.ts";
import type {
  ByteSpan,
  EvidenceRange,
  FileEvidence,
  Range,
  ReadingLead,
  SourceDecision,
} from "#jevgrep/types.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-selection-state.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-selection-state.selected-above */
const SELECTED_ABOVE = 0.5;
/** @hime5 cc-jev-pruner.jevgrep-selection-state.lead-above */
const LEAD_ABOVE = 0.25;

/** @hime5 cc-jev-pruner.jevgrep-selection-state.selection */
export interface Selection {
  readonly selected: readonly ByteSpan[];
  readonly coordinates: readonly Range[];
  readonly context: readonly ByteSpan[];
  readonly leads: Readonly<Record<string, ReadingLead>>;
  readonly decisions: Readonly<Record<string, SourceDecision>>;
}

/** @hime5 cc-jev-pruner.jevgrep-selection-state.scored */
export interface Scored {
  readonly unit: SourceUnit;
  readonly value: number;
}

const spanKey = (span: ByteSpan): string => `${String(span.start)}:${String(span.end)}`;

const leadKey = (lead: ReadingLead): string =>
  `${lead.name}:${String(lead.range.startLine)}:${String(lead.range.endLine)}:${Option.match(
    lead.range.bytes,
    { onNone: () => "", onSome: spanKey },
  )}`;

export const initialSelection = (
  text: SourceText,
  previous: Option.Option<FileEvidence>,
): Selection => {
  const spans = (ranges: readonly EvidenceRange[]): readonly ByteSpan[] =>
    pipe(
      ranges,
      Arr.map((range) => spanForRange(text, range)),
    );
  return Option.match(previous, {
    onNone: () => ({ selected: [], coordinates: [], context: [], leads: {}, decisions: {} }),
    onSome: (file) => ({
      selected: spans(file.selected),
      coordinates: [],
      context: spans(file.rendered),
      leads: Rec.fromEntries(
        pipe(
          file.leads,
          Arr.map((lead) => [leadKey(lead), lead] as const),
        ),
      ),
      decisions: Rec.fromEntries(
        pipe(
          file.sourceDecisions,
          Arr.map((decision) => [spanKey(spanForRange(text, decision.range)), decision] as const),
        ),
      ),
    }),
  });
};

const answerAt = (answers: Answers, key: string): number =>
  Option.getOrElse(Rec.get(answers, key), () => NONE);

export const scoresOf = (
  group: readonly SourceUnit[],
  answers: Answers,
  referencing: boolean,
): readonly Scored[] =>
  pipe(
    group,
    Arr.map((unit, index) => {
      const at = String(index);
      const direct = Math.min(answerAt(answers, `q${at}`), answerAt(answers, `scope${at}`));
      const reference = choose(referencing, answerAt(answers, `ref${at}`), NONE);
      return { unit, value: Math.max(direct, reference) };
    }),
  );

const leadRange = (text: SourceText, unit: SourceUnit): EvidenceRange =>
  choose(isPartialLine(text, unit), rangeForSpan(text, unit.bytes), {
    ...unit.range,
    bytes: Option.none(),
  });

const withLead = (text: SourceText, selection: Selection, scored: Scored): Selection => {
  if (scored.value <= LEAD_ABOVE || Str.endsWith(".context")(scored.unit.name)) {
    return selection;
  }
  const lead = { name: scored.unit.name, range: leadRange(text, scored.unit), score: scored.value };
  return { ...selection, leads: { ...selection.leads, [leadKey(lead)]: lead } };
};

const withChoice = (text: SourceText, selection: Selection, scored: Scored): Selection => {
  const span = scored.unit.bytes;
  if (scored.value <= SELECTED_ABOVE) {
    return selection;
  }
  return {
    ...selection,
    selected: [...selection.selected, span],
    context: [...selection.context, span],
    coordinates: choose(isPartialLine(text, scored.unit), selection.coordinates, [
      ...selection.coordinates,
      scored.unit.range,
    ]),
  };
};

/** @hime5 cc-jev-pruner.jevgrep-selection-state.applying */
export interface Applying {
  readonly text: SourceText;
  readonly referencing: boolean;
}

export const applied = (applying: Applying, selection: Selection, scored: Scored): Selection => {
  const { text } = applying;
  const span = scored.unit.bytes;
  const decided: Selection = {
    ...selection,
    decisions: {
      ...selection.decisions,
      [spanKey(span)]: { range: rangeForSpan(text, span), score: scored.value },
    },
    selected: choose(
      applying.referencing && scored.value <= SELECTED_ABOVE,
      withoutSpan(selection.selected, span),
      selection.selected,
    ),
  };
  return withLead(text, withChoice(text, decided, scored), scored);
};
