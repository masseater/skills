import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import type { Evaluator } from "#jevgrep/evaluator.ts";
import type { Declaration } from "#jevgrep/requests.ts";
import { fileOf } from "#jevgrep/selection-file.ts";
import { counted, runGroups } from "#jevgrep/selection-run.ts";
import type { FileAsk, Run } from "#jevgrep/selection-run.ts";
import { initialSelection } from "#jevgrep/selection-state.ts";
import { groupsOf, inspectedUnits } from "#jevgrep/selection-units.ts";
import type { FileEvidence, Tally } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-selection.selection-result */
export interface SelectionResult {
  readonly file: FileEvidence;
  readonly declarations: readonly Declaration[];
  readonly issues: readonly Tally[];
  readonly providerFailure: Option.Option<string>;
}

const freshPrevious = (ask: FileAsk): Option.Option<FileEvidence> =>
  pipe(
    ask.previous,
    Option.filter(
      (file) => file.path === ask.snapshot.path && file.contentHash === ask.snapshot.contentHash,
    ),
  );

const tallies = (issues: Readonly<Record<string, number>>): readonly Tally[] =>
  pipe(
    Rec.toEntries(issues),
    Arr.map(([kind, count]) => ({ kind, count })),
  );

export const selectFile = Effect.fn("selectFile")(function* selectFile(
  ask: FileAsk,
  evaluator: Evaluator,
) {
  const { text, inspection, units } = yield* inspectedUnits(ask.snapshot);
  const previous = freshPrevious(ask);
  const changed = Option.isSome(ask.previous) && Option.isNone(previous);
  const start: Run = {
    selection: initialSelection(text, previous),
    issues: choose(changed, counted({}, "changed"), {}),
    providerFailure: Option.none(),
  };
  const run = yield* runGroups(
    { source: { snapshot: ask.snapshot, text }, ask, evaluator },
    start,
    groupsOf(text, units),
  );
  const file = yield* fileOf({ ask, text, inspection, run });
  return {
    file,
    declarations: pipe(
      units,
      Arr.map((unit) => ({
        name: unit.name,
        startLine: unit.range.startLine,
        endLine: unit.range.endLine,
      })),
    ),
    issues: tallies(run.issues),
    providerFailure: run.providerFailure,
  } satisfies SelectionResult;
});
