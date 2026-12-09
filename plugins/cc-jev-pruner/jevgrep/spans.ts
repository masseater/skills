import { Array as Arr, Option, Order, pipe } from "effect";

import { foldLeft } from "#hooks/index.ts";
import type { ByteSpan } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-spans.one */
const ONE = 1;

const byStart: Order.Order<ByteSpan> = Order.combineAll([
  Order.mapInput(Order.Number, (span: ByteSpan) => span.start),
  Order.mapInput(Order.Number, (span: ByteSpan) => span.end),
]);

const joined = (merged: readonly ByteSpan[], span: ByteSpan): readonly ByteSpan[] =>
  Option.match(Arr.last(merged), {
    onNone: () => [span],
    onSome: (last) => {
      if (span.start > last.end) {
        return [...merged, span];
      }
      return [
        ...Arr.dropRight(merged, ONE),
        { start: last.start, end: Math.max(last.end, span.end) },
      ];
    },
  });

export const mergeSpans = (spans: readonly ByteSpan[]): readonly ByteSpan[] =>
  foldLeft(
    pipe(
      spans,
      Arr.filter((span) => span.end > span.start),
      Arr.sortBy(byStart),
    ),
    [],
    joined,
  );

export const withoutSpan = (spans: readonly ByteSpan[], cut: ByteSpan): readonly ByteSpan[] =>
  pipe(
    spans,
    Arr.flatMap((span) => {
      if (span.end <= cut.start || span.start >= cut.end) {
        return [span];
      }
      return [
        ...pipe(
          [{ start: span.start, end: cut.start }],
          Arr.filter(() => span.start < cut.start),
        ),
        ...pipe(
          [{ start: cut.end, end: span.end }],
          Arr.filter(() => span.end > cut.end),
        ),
      ];
    }),
  );

export const intersection = (left: ByteSpan, right: ByteSpan): Option.Option<ByteSpan> => {
  const start = Math.max(left.start, right.start);
  const end = Math.min(left.end, right.end);
  return Option.liftPredicate({ start, end }, () => start < end);
};

export const overlapsAny = (spans: readonly ByteSpan[], span: ByteSpan): boolean =>
  pipe(
    spans,
    Arr.some((other) => other.start < span.end && other.end > span.start),
  );
