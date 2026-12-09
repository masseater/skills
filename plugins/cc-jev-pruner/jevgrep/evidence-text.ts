import { Option } from "effect";

import { lineAt, offsetAt, lineStart } from "#jevgrep/text.ts";
import type { SourceText } from "#jevgrep/text.ts";
import type { ByteSpan, EvidenceRange, Range } from "#jevgrep/types.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-evidence-text.one */
const ONE = 1;

export const whole = (range: Range): EvidenceRange => ({
  startLine: range.startLine,
  endLine: range.endLine,
  bytes: Option.none(),
});

export const spanForRange = (text: SourceText, range: EvidenceRange): ByteSpan =>
  Option.getOrElse(range.bytes, () => ({
    start: lineStart(text, range.startLine),
    end: offsetAt(text, range.endLine),
  }));

export const rangeForSpan = (text: SourceText, span: ByteSpan): EvidenceRange => {
  const startLine = lineAt(text, span.start);
  const endLine = lineAt(text, Math.max(span.start, span.end - ONE));
  const exact = span.start === lineStart(text, startLine) && span.end === offsetAt(text, endLine);
  return { startLine, endLine, bytes: Option.liftPredicate(span, () => !exact) };
};

export const isPartialLine = (text: SourceText, unit: SourceUnit): boolean =>
  unit.bytes.start !== lineStart(text, unit.range.startLine) ||
  unit.bytes.end !== offsetAt(text, unit.range.endLine);

export const isPartial = (range: EvidenceRange): boolean => Option.isSome(range.bytes);
