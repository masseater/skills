import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { isPartial, rangeForSpan } from "#jevgrep/evidence-text.ts";
import { intersection, mergeSpans, overlapsAny } from "#jevgrep/spans.ts";
import { offsetAt, lineStart, linesIn, sliceBytes } from "#jevgrep/text.ts";
import type { SourceText } from "#jevgrep/text.ts";
import type { ByteSpan, EvidenceRange, Excerpt, Range } from "#jevgrep/types.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-excerpts.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-excerpts.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-excerpts.padding */
const PADDING = 3;
/** @hime5 cc-jev-pruner.jevgrep-excerpts.source-unit-bytes */
export const SOURCE_UNIT_BYTES = 24_000;

/** @hime5 cc-jev-pruner.jevgrep-excerpts.excerpt-source */
export interface ExcerptSource {
  readonly text: SourceText;
  readonly comments: readonly Range[];
  readonly chosen: readonly ByteSpan[];
}

/** @hime5 cc-jev-pruner.jevgrep-excerpts.excerpts */
export interface Excerpts {
  readonly rendered: readonly EvidenceRange[];
  readonly excerpts: readonly Excerpt[];
}

const blankBetween = (text: SourceText, from: number, to: number): boolean =>
  pipe(
    text.lines,
    Arr.drop(from),
    Arr.take(Math.max(to - from, NONE)),
    Arr.every((line) => Str.isEmpty(Str.trim(line))),
  );

const touches = (text: SourceText, window: Range, comment: Range): boolean =>
  (comment.startLine <= window.endLine && comment.endLine >= window.startLine) ||
  (comment.endLine < window.startLine &&
    blankBetween(text, comment.endLine, window.startLine - ONE)) ||
  (comment.startLine > window.endLine &&
    blankBetween(text, window.endLine, comment.startLine - ONE));

const widenedOnce = (source: ExcerptSource, window: Range): Range =>
  pipe(
    source.comments,
    Arr.filter((comment) => touches(source.text, window, comment)),
    Arr.map((comment) => ({
      startLine: Math.min(window.startLine, comment.startLine),
      endLine: Math.max(window.endLine, comment.endLine),
    })),
    Arr.head,
    Option.getOrElse(() => window),
  );

const widened = (source: ExcerptSource, range: Range): Range => {
  let window = {
    startLine: Math.max(ONE, range.startLine - PADDING),
    endLine: Math.min(source.text.lines.length, range.endLine + PADDING),
  };
  let next = widenedOnce(source, window);
  while (next.startLine !== window.startLine || next.endLine !== window.endLine) {
    window = next;
    next = widenedOnce(source, window);
  }
  return window;
};

const longLineSpans = (source: ExcerptSource, line: number): readonly ByteSpan[] => {
  const span = { start: lineStart(source.text, line), end: offsetAt(source.text, line) };
  return pipe(
    source.chosen,
    Arr.flatMap((chosen) => Option.toArray(intersection(chosen, span))),
  );
};

const windowSpans = (source: ExcerptSource, window: Range): readonly ByteSpan[] => {
  const spans: ByteSpan[] = [];
  let segmentStart = lineStart(source.text, window.startLine);
  for (let line = window.startLine; line <= window.endLine; line += ONE) {
    const start = lineStart(source.text, line);
    const end = offsetAt(source.text, line);
    if (end - start > SOURCE_UNIT_BYTES) {
      spans.push({ start: segmentStart, end: start }, ...longLineSpans(source, line));
      segmentStart = end;
    }
  }
  spans.push({ start: segmentStart, end: offsetAt(source.text, window.endLine) });
  return spans;
};

const renderedRange = (
  source: ExcerptSource,
  windows: readonly Range[],
  span: ByteSpan,
): EvidenceRange => {
  const range = rangeForSpan(source.text, span);
  const reachesEnd =
    !isPartial(range) &&
    span.end === source.text.bytes.length &&
    pipe(
      windows,
      Arr.some((window) => window.endLine === source.text.lines.length),
    );
  if (reachesEnd) {
    return { ...range, endLine: source.text.lines.length };
  }
  return range;
};

const excerptOf = (source: ExcerptSource, range: EvidenceRange, span: ByteSpan): Excerpt => ({
  range,
  source: Option.match(range.bytes, {
    onNone: () => linesIn(source.text, range),
    onSome: () => sliceBytes(source.text, span),
  }),
});

export const excerptsFor = (
  source: ExcerptSource,
  ranges: readonly Range[],
  rendered: readonly ByteSpan[],
): Excerpts => {
  const windows = pipe(
    ranges,
    Arr.map((range) => widened(source, range)),
  );
  const output = mergeSpans([
    ...rendered,
    ...pipe(
      windows,
      Arr.flatMap((window) => windowSpans(source, window)),
    ),
  ]);
  const pairs = pipe(
    output,
    Arr.map((span) => [renderedRange(source, windows, span), span] as const),
  );
  return {
    rendered: pipe(
      pairs,
      Arr.map(([range]) => range),
    ),
    excerpts: pipe(
      pairs,
      Arr.map(([range, span]) => excerptOf(source, range, span)),
    ),
  };
};

const headersOf = (
  source: ExcerptSource,
  units: readonly SourceUnit[],
  spans: readonly ByteSpan[],
): readonly Range[] =>
  pipe(
    units,
    Arr.filter((unit) => overlapsAny(spans, unit.bytes)),
    Arr.flatMap((unit) => unit.ownerHeaders),
    Arr.filter(
      (header) =>
        offsetAt(source.text, header.endLine) - lineStart(source.text, header.startLine) <=
        SOURCE_UNIT_BYTES,
    ),
    Arr.map((header) => [`${String(header.startLine)}:${String(header.endLine)}`, header] as const),
    Rec.fromEntries,
    Rec.values,
  );

export const presentationFor = (
  source: ExcerptSource,
  units: readonly SourceUnit[],
  spans: readonly ByteSpan[],
): Excerpts => {
  const ranges = pipe(
    spans,
    Arr.map((span) => [span, rangeForSpan(source.text, span)] as const),
  );
  return excerptsFor(
    source,
    [
      ...pipe(
        ranges,
        Arr.filter(([, range]) => !isPartial(range)),
        Arr.map(([, range]) => range),
      ),
      ...headersOf(source, units, spans),
    ],
    pipe(
      ranges,
      Arr.filter(([, range]) => isPartial(range)),
      Arr.map(([span]) => span),
    ),
  );
};
