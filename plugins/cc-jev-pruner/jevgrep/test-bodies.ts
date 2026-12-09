import { Array as Arr, Effect, Number as Num, Option, Order, String as Str, pipe } from "effect";

import { jsonText } from "#hooks/index.ts";
import { batchesWhile } from "#jevgrep/batches.ts";
import type { Batch } from "#jevgrep/batches.ts";
import { shownExcerpts, wholeLinesShown } from "#jevgrep/call-context.ts";
import { isPartial } from "#jevgrep/evidence-text.ts";
import type { TestCandidate } from "#jevgrep/requests.ts";
import { DEFAULT_BOUNDS, inspect } from "#jevgrep/source.ts";
import { byteLength, linesIn, sourceText } from "#jevgrep/text.ts";
import type { FileEvidence, Range, Snapshot } from "#jevgrep/types.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-test-bodies.batch-items */
const BATCH_ITEMS = 32;
/** @hime5 cc-jev-pruner.jevgrep-test-bodies.batch-bytes */
const BATCH_BYTES = 64_000;

/** @hime5 cc-jev-pruner.jevgrep-test-bodies.test-input */
export interface TestInput {
  readonly snapshot: Snapshot;
  readonly file: FileEvidence;
}

const contains = (outer: Range, inner: Range): boolean =>
  outer.startLine <= inner.startLine && outer.endLine >= inner.endLine;

const eligibleUnit = (file: FileEvidence, unit: SourceUnit): boolean =>
  !unit.partial &&
  !Str.endsWith(".context")(unit.name) &&
  pipe(
    file.selected,
    Arr.some((range) => !isPartial(range) && contains(range, unit.range)),
  ) &&
  pipe(
    shownExcerpts(file),
    Arr.some((excerpt) => contains(excerpt.range, unit.range)),
  );

const candidatesIn = Effect.fn("candidatesIn")(function* candidatesIn(input: TestInput) {
  const { snapshot, file } = input;
  if (!Arr.contains(file.roles, "test") || !wholeLinesShown(snapshot, file)) {
    return [];
  }
  const inspection = yield* inspect(snapshot, DEFAULT_BOUNDS);
  if (inspection.mode !== "python" || Option.isSome(inspection.fallback)) {
    return [];
  }
  const text = sourceText(snapshot.source);
  return pipe(
    inspection.units,
    Arr.filter((unit) => eligibleUnit(file, unit)),
    Arr.map((unit): TestCandidate => ({
      path: snapshot.path,
      name: unit.name,
      startLine: unit.range.startLine,
      endLine: unit.range.endLine,
      source: linesIn(text, unit.range),
    })),
  );
});

const byPath = Order.mapInput(Order.String, (input: TestInput) => input.snapshot.path);

const sizeOf = (batch: readonly TestCandidate[]): number =>
  pipe(
    batch,
    Arr.map((candidate) => byteLength(jsonText(candidate))),
    Num.sumAll,
  );

export const testCandidates = Effect.fn("testCandidates")(function* testCandidates(
  inputs: readonly TestInput[],
) {
  const found = yield* Effect.forEach(Arr.sortBy(byPath)(inputs), candidatesIn, {
    concurrency: 1,
  });
  return batchesWhile(
    Arr.flatten(found),
    (batch: Batch<TestCandidate>, item) =>
      batch.length < BATCH_ITEMS && sizeOf([...batch, item]) <= BATCH_BYTES,
  );
});
