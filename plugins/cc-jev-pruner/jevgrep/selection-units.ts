import { Array as Arr, Effect, Option, pipe } from "effect";

import { choose } from "#/hooks/choose.ts";
import { SOURCE_UNIT_BYTES } from "#/jevgrep/excerpts.ts";
import { MAX_PARSE_BYTES, inspect } from "#/jevgrep/source.ts";
import type { Inspection } from "#/jevgrep/source.ts";
import { byteLength, lineAt, lineEnd, lineStart, linesIn, sourceText } from "#/jevgrep/text.ts";
import type { SourceText } from "#/jevgrep/text.ts";
import type { Snapshot } from "#/jevgrep/types.ts";
import { splitSource } from "#/jevgrep/units.ts";
import type { SourceUnit } from "#/jevgrep/units.ts";

const ONE = 1;
const TEXT_UNIT_BYTES = 3000;
const BLOCK_LINES = 16;
const GROUP_BYTES = 42_000;
export const SOURCE_BATCH_SIZE = 128;

export const hasGiantLine = (text: SourceText): boolean =>
  pipe(
    text.lines,
    Arr.some((line) => byteLength(line) > SOURCE_UNIT_BYTES),
  );

const textSplit = (snapshot: Snapshot, text: SourceText): readonly SourceUnit[] =>
  pipe(
    splitSource(snapshot, TEXT_UNIT_BYTES),
    Arr.map((unit) => ({
      ...unit,
      range: {
        ...unit.range,
        endLine: lineAt(text, Math.max(unit.bytes.start, unit.bytes.end - ONE)),
      },
    })),
  );

const blocksOf = (text: SourceText, unit: SourceUnit): readonly SourceUnit[] => {
  if (byteLength(linesIn(text, unit.range)) <= SOURCE_UNIT_BYTES) {
    return [unit];
  }
  const count = Math.ceil((unit.range.endLine - unit.range.startLine + ONE) / BLOCK_LINES);
  return pipe(
    Arr.makeBy(count, (index) => unit.range.startLine + index * BLOCK_LINES),
    Arr.map((start) => {
      const end = Math.min(unit.range.endLine, start + BLOCK_LINES - ONE);
      return {
        id: `${unit.name}:${String(start)}:${String(end)}`,
        name: unit.name,
        range: { startLine: start, endLine: end },
        bytes: { start: lineStart(text, start), end: lineEnd(text, end) },
        partial: true,
        ownerHeaders: [],
      };
    }),
  );
};

export interface UnitSource {
  readonly snapshot: Snapshot;
  readonly text: SourceText;
  readonly inspection: Inspection;
}

export const selectionUnits = (source: UnitSource): readonly SourceUnit[] => {
  if (hasGiantLine(source.text)) {
    return source.inspection.units;
  }
  const onlyText =
    source.inspection.mode === "text" ||
    pipe(
      source.inspection.units,
      Arr.every((unit) => unit.partial),
    );
  const units = choose(onlyText, textSplit(source.snapshot, source.text), source.inspection.units);
  return pipe(
    units,
    Arr.flatMap((unit) => blocksOf(source.text, unit)),
  );
};

const fits = (text: SourceText, group: readonly SourceUnit[], unit: SourceUnit): boolean =>
  group.length < SOURCE_BATCH_SIZE &&
  pipe(
    Arr.head(group),
    Option.match({
      onNone: () => true,
      onSome: (first) =>
        byteLength(
          linesIn(text, { startLine: first.range.startLine, endLine: unit.range.endLine }),
        ) <= GROUP_BYTES,
    }),
  );

export const groupsOf = (
  text: SourceText,
  units: readonly SourceUnit[],
): readonly Arr.NonEmptyReadonlyArray<SourceUnit>[] => {
  const groups: Arr.NonEmptyReadonlyArray<SourceUnit>[] = [];
  let pending: readonly SourceUnit[] = [];
  for (const unit of units) {
    if (Arr.isReadonlyArrayNonEmpty(pending) && !fits(text, pending, unit)) {
      groups.push(pending);
      pending = [];
    }
    pending = [...pending, unit];
  }
  if (Arr.isReadonlyArrayNonEmpty(pending)) {
    groups.push(pending);
  }
  return groups;
};

export const inspectedUnits = Effect.fn("inspectedUnits")(function* inspectedUnits(
  snapshot: Snapshot,
) {
  const text = sourceText(snapshot.source);
  const maxUnitBytes = choose(
    hasGiantLine(text),
    SOURCE_UNIT_BYTES,
    Math.max(SOURCE_UNIT_BYTES, text.bytes.length),
  );
  const inspection = yield* inspect(snapshot, { maxUnitBytes, maxParseBytes: MAX_PARSE_BYTES });
  return { text, inspection, units: selectionUnits({ snapshot, text, inspection }) };
});
