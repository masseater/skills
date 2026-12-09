import { Array as Arr, Option, String as Str, pipe } from "effect";

import {
  backToCharacter,
  byteAt,
  decoded,
  lastNewline,
  offsetAt,
  lineStart,
  sliceBytes,
  sourceText,
} from "#jevgrep/text.ts";
import type { SourceText } from "#jevgrep/text.ts";
import type { ByteSpan, Range, Snapshot } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-units.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-units.newline */
const NEWLINE = 10;

/** @hime5 cc-jev-pruner.jevgrep-units.source-unit */
export interface SourceUnit {
  readonly id: string;
  readonly name: string;
  readonly range: Range;
  readonly bytes: ByteSpan;
  readonly partial: boolean;
  readonly ownerHeaders: readonly Range[];
}

/** @hime5 cc-jev-pruner.jevgrep-units.chunking */
export interface Chunking {
  readonly name: string;
  readonly maxBytes: number;
  readonly partial: boolean;
}

const pieceEnd = (text: SourceText, span: ByteSpan, maxBytes: number): number => {
  const { start, end } = span;
  const limit = Math.min(end, start + maxBytes);
  if (limit >= end) {
    return limit;
  }
  const cut = backToCharacter(text.bytes, { at: limit, floor: start });
  return pipe(
    lastNewline(text.bytes, { start, end: cut }),
    Option.map((newline) => start + newline + ONE),
    Option.getOrElse(() => cut),
  );
};

const newlinesIn = (part: string): number => Str.split("\n")(part).length - ONE;

/** @hime5 cc-jev-pruner.jevgrep-units.piece */
interface Piece {
  readonly start: number;
  readonly finish: number;
  readonly line: number;
  readonly part: string;
}

const unitOf = (chunking: Chunking, piece: Piece, whole: ByteSpan): SourceUnit => {
  const { part } = piece;
  const trailing = Number(Str.endsWith("\n")(part));
  return {
    id: `${chunking.name}:${String(piece.start)}:${String(piece.finish)}`,
    name: chunking.name,
    range: { startLine: piece.line, endLine: piece.line + newlinesIn(part) - trailing },
    bytes: { start: piece.start, end: piece.finish },
    partial: chunking.partial || whole.start !== piece.start || piece.finish !== whole.end,
    ownerHeaders: [],
  };
};

const lastLineFixed = (
  text: SourceText,
  range: Range,
  units: readonly SourceUnit[],
): readonly SourceUnit[] => {
  const lineCount = text.lines.length;
  if (byteAt(text.bytes, text.bytes.length - ONE) !== NEWLINE || range.endLine !== lineCount) {
    return units;
  }
  return pipe(
    units,
    Arr.map((unit, index) => {
      if (index !== units.length - ONE) {
        return unit;
      }
      return { ...unit, range: { ...unit.range, endLine: lineCount } };
    }),
  );
};

/** @hime5 cc-jev-pruner.jevgrep-units.walk */
interface Walk {
  readonly whole: ByteSpan;
  readonly line: number;
}

const piecesOf = (text: SourceText, walk: Walk, chunking: Chunking): readonly SourceUnit[] =>
  Arr.unfold({ start: walk.whole.start, line: walk.line }, (cursor) => {
    if (cursor.start >= walk.whole.end) {
      return Option.none();
    }
    const finish = pieceEnd(text, { start: cursor.start, end: walk.whole.end }, chunking.maxBytes);
    const part = decoded(text.bytes.subarray(cursor.start, finish));
    const unit = unitOf(chunking, { ...cursor, finish, part }, walk.whole);
    return Option.some([unit, { start: finish, line: cursor.line + newlinesIn(part) }] as const);
  });

export const textUnits = (
  text: SourceText,
  range: Range,
  chunking: Chunking,
): readonly SourceUnit[] => {
  const whole = {
    start: Math.min(text.bytes.length, lineStart(text, range.startLine)),
    end: Math.min(text.bytes.length, offsetAt(text, range.endLine)),
  };
  return lastLineFixed(text, range, piecesOf(text, { whole, line: range.startLine }, chunking));
};

export const wholeRange = (text: SourceText): Range => ({
  startLine: ONE,
  endLine: text.lines.length,
});

export const splitSource = (snapshot: Snapshot, maxBytes: number): readonly SourceUnit[] => {
  const text = sourceText(snapshot.source);
  return textUnits(text, wholeRange(text), { name: "source", maxBytes, partial: false });
};

export const sourceOfUnit = (text: SourceText, unit: SourceUnit): string =>
  sliceBytes(text, unit.bytes);
