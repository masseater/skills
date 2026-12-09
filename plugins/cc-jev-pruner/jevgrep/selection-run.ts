import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { jsonText, foldLeft } from "#hooks/index.ts";
import type { EvaluationFailed } from "#jevgrep/evaluation-failed.ts";
import type { Evaluator } from "#jevgrep/evaluator.ts";
import { groupRequest } from "#jevgrep/selection-context.ts";
import type { GroupAsk, GroupSource } from "#jevgrep/selection-context.ts";
import { applied, scoresOf } from "#jevgrep/selection-state.ts";
import type { Selection } from "#jevgrep/selection-state.ts";
import { byteLength } from "#jevgrep/text.ts";
import type { FileEvidence, Snapshot } from "#jevgrep/types.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-selection-run.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-selection-run.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-selection-run.half */
const HALF = 2;
/** @hime5 cc-jev-pruner.jevgrep-selection-run.max-state-bytes */
const MAX_STATE_BYTES = 80_000;

/** @hime5 cc-jev-pruner.jevgrep-selection-run.group */
export type Group = Arr.NonEmptyReadonlyArray<SourceUnit>;

/** @hime5 cc-jev-pruner.jevgrep-selection-run.run */
export interface Run {
  readonly selection: Selection;
  readonly issues: Readonly<Record<string, number>>;
  readonly providerFailure: Option.Option<string>;
}

/** @hime5 cc-jev-pruner.jevgrep-selection-run.file-ask */
export interface FileAsk extends GroupAsk {
  readonly snapshot: Snapshot;
  readonly score: number;
  readonly previous: Option.Option<FileEvidence>;
}

/** @hime5 cc-jev-pruner.jevgrep-selection-run.run-context */
export interface RunContext {
  readonly source: GroupSource;
  readonly ask: GroupAsk;
  readonly evaluator: Evaluator;
}

/** @hime5 cc-jev-pruner.jevgrep-selection-run.step */
type Step =
  | { readonly kind: "split"; readonly parts: readonly Group[] }
  | { readonly kind: "done"; readonly run: Run; readonly stop: boolean };

export const counted = (
  issues: Readonly<Record<string, number>>,
  kind: string,
): Readonly<Record<string, number>> => ({
  ...issues,
  [kind]: Option.getOrElse(Rec.get(issues, kind), () => NONE) + ONE,
});

const halves = (group: Group): readonly Group[] => {
  const [left, right] = Arr.splitAt(group, Math.ceil(group.length / HALF));
  return pipe(
    [left, right],
    Arr.map(Option.liftPredicate(Arr.isReadonlyArrayNonEmpty<SourceUnit>)),
    Arr.getSomes,
  );
};

const failed = (run: Run, error: EvaluationFailed): Step => {
  const issues = counted(run.issues, error.kind);
  if (error.kind !== "provider") {
    return { kind: "done", run: { ...run, issues }, stop: true };
  }
  const providerFailure = Option.orElse(run.providerFailure, () => Option.some(error.message));
  return { kind: "done", run: { ...run, issues, providerFailure }, stop: false };
};

const stepGroup = (context: RunContext, run: Run, group: Group): Effect.Effect<Step> => {
  const request = groupRequest(context.source, context.ask, group);
  if (group.length > ONE && byteLength(jsonText(request.state)) > MAX_STATE_BYTES) {
    return Effect.succeed({ kind: "split", parts: halves(group) });
  }
  const applying = {
    text: context.source.text,
    referencing: Option.isSome(context.ask.evidence),
  };
  return context.evaluator.evaluate(request, false).pipe(
    Effect.map((answers): Step => {
      const selection = foldLeft(
        scoresOf(group, answers, applying.referencing),
        run.selection,
        (current, scored) => applied(applying, current, scored),
      );
      return { kind: "done", run: { ...run, selection }, stop: false };
    }),
    Effect.catchTag("EvaluationFailed", (failure) => Effect.succeed(failed(run, failure))),
  );
};

export const runGroups = Effect.fn("runGroups")(function* runGroups(
  context: RunContext,
  start: Run,
  groups: readonly Group[],
) {
  let queue = groups;
  let run = start;
  while (Arr.isReadonlyArrayNonEmpty(queue)) {
    const [group, ...rest] = queue;
    const step = yield* stepGroup(context, run, group);
    if (step.kind === "split") {
      queue = [...step.parts, ...rest];
    } else {
      ({ run } = step);
      queue = pipe(
        rest,
        Arr.filter(() => !step.stop),
      );
    }
  }
  return run;
});
