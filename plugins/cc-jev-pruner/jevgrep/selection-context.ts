import { Array as Arr, pipe } from "effect";
import type { Option } from "effect";

import { isPartialLine } from "#jevgrep/evidence-text.ts";
import { SOURCE_UNIT_BYTES } from "#jevgrep/excerpts.ts";
import { evidenceRequest } from "#jevgrep/requests.ts";
import type { EvaluationRequest, Evidence } from "#jevgrep/requests.ts";
import { byteLength, linesIn } from "#jevgrep/text.ts";
import type { SourceText } from "#jevgrep/text.ts";
import type { Range, Snapshot } from "#jevgrep/types.ts";
import { sourceOfUnit } from "#jevgrep/units.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-selection-context.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-selection-context.opening-lines */
const OPENING_LINES = 20;
/** @hime5 cc-jev-pruner.jevgrep-selection-context.surrounding-lines */
const SURROUNDING_LINES = 8;
/** @hime5 cc-jev-pruner.jevgrep-selection-context.whole-file-context-bytes */
export const WHOLE_FILE_CONTEXT_BYTES = 16_000;

/** @hime5 cc-jev-pruner.jevgrep-selection-context.group-source */
export interface GroupSource {
  readonly snapshot: Snapshot;
  readonly text: SourceText;
}

const unitContext = (text: SourceText, unit: SourceUnit): string =>
  `Source lines ${String(unit.range.startLine)}-${String(unit.range.endLine)}; source bytes ${String(unit.bytes.start)}-${String(unit.bytes.end)}:\n${sourceOfUnit(text, unit)}`;

const surroundingOf = (text: SourceText, group: Arr.NonEmptyReadonlyArray<SourceUnit>): Range => ({
  startLine: Math.max(ONE, Arr.headNonEmpty(group).range.startLine - SURROUNDING_LINES),
  endLine: Math.min(text.lines.length, Arr.lastNonEmpty(group).range.endLine + SURROUNDING_LINES),
});

const openingOf = (text: SourceText): Range => ({
  startLine: ONE,
  endLine: Math.min(text.lines.length, OPENING_LINES),
});

const oversized = (text: SourceText, ranges: readonly Range[]): boolean =>
  pipe(
    ranges,
    Arr.flatMap((range) =>
      Arr.take(Arr.drop(text.lines, range.startLine - ONE), range.endLine - range.startLine + ONE),
    ),
    Arr.some((line) => byteLength(line) > SOURCE_UNIT_BYTES),
  );

export const groupContext = (
  source: GroupSource,
  group: Arr.NonEmptyReadonlyArray<SourceUnit>,
): string => {
  const { text } = source;
  const surrounding = surroundingOf(text, group);
  const opening = openingOf(text);
  const partial = pipe(
    group,
    Arr.some((unit) => isPartialLine(text, unit)),
  );
  if (partial || oversized(text, [opening, surrounding])) {
    return pipe(
      group,
      Arr.map((unit) => unitContext(text, unit)),
      Arr.join("\n"),
    );
  }
  if (text.bytes.length <= WHOLE_FILE_CONTEXT_BYTES) {
    return source.snapshot.source;
  }
  return `Opening context:\n${linesIn(text, opening)}\nSource lines ${String(surrounding.startLine)}-${String(surrounding.endLine)}:\n${linesIn(text, surrounding)}`;
};

/** @hime5 cc-jev-pruner.jevgrep-selection-context.group-ask */
export interface GroupAsk {
  readonly query: string;
  readonly evidence: Option.Option<readonly Evidence[]>;
}

export const groupRequest = (
  source: GroupSource,
  ask: GroupAsk,
  group: Arr.NonEmptyReadonlyArray<SourceUnit>,
): EvaluationRequest =>
  evidenceRequest({
    query: ask.query,
    path: source.snapshot.path,
    source: groupContext(source, group),
    declarations: pipe(
      group,
      Arr.map((unit) => ({
        name: unit.name,
        startLine: unit.range.startLine,
        endLine: unit.range.endLine,
      })),
    ),
    selected: ask.evidence,
  });
