import { Array as Arr, Effect, Option, Record as Rec, Ref } from "effect";

import { choose } from "#hooks/index.ts";
import type { EvaluationFailed } from "#jevgrep/evaluation-failed.ts";
import type { Evaluator } from "#jevgrep/evaluator.ts";
import type { Reader } from "#jevgrep/filesystem.ts";
import type { FilePreview, NavigationItem } from "#jevgrep/requests.ts";
import type { SelectionResult } from "#jevgrep/selection.ts";
import type { Candidate, Snapshot } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-retrieval-state.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-retrieval-state.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-retrieval-state.stopping */
const STOPPING = ["authentication", "request-limit", "cancelled"];

/** @hime5 cc-jev-pruner.jevgrep-retrieval-state.progress */
export interface Progress {
  readonly issues: Readonly<Record<string, number>>;
  readonly providerFailure: Option.Option<string>;
  readonly stopped: boolean;
  readonly candidates: Readonly<Record<string, Candidate>>;
  readonly snapshots: Readonly<Record<string, Snapshot>>;
  readonly previews: Readonly<Record<string, FilePreview>>;
  readonly pruned: Readonly<Record<string, NavigationItem>>;
  readonly visited: Readonly<Record<string, true>>;
  readonly probes: Readonly<Record<string, true>>;
  readonly firstSelections: Readonly<Record<string, SelectionResult>>;
  readonly entriesSeen: number;
  readonly navigationBytes: number;
  readonly positiveScores: number;
  readonly strongSeen: boolean;
  readonly confidentSeen: boolean;
}

/** @hime5 cc-jev-pruner.jevgrep-retrieval-state.retrieval */
export interface Retrieval {
  readonly query: string;
  readonly reader: Reader;
  readonly evaluator: Evaluator;
  readonly progress: Ref.Ref<Progress>;
}

export const EMPTY_PROGRESS: Progress = {
  issues: {},
  providerFailure: Option.none(),
  stopped: false,
  candidates: {},
  snapshots: {},
  previews: {},
  pruned: {},
  visited: {},
  probes: {},
  firstSelections: {},
  entriesSeen: NONE,
  navigationBytes: NONE,
  positiveScores: NONE,
  strongSeen: false,
  confidentSeen: false,
};

export const progressOf = (retrieval: Retrieval): Effect.Effect<Progress> =>
  Ref.get(retrieval.progress);

export const updated = (
  retrieval: Retrieval,
  change: (progress: Progress) => Progress,
): Effect.Effect<void> => Ref.update(retrieval.progress, change);

/** @hime5 cc-jev-pruner.jevgrep-retrieval-state.noted */
export interface Noted {
  readonly kind: string;
  readonly count: number;
  readonly message: Option.Option<string>;
}

const noted = (progress: Progress, note: Noted): Progress => ({
  ...progress,
  issues: {
    ...progress.issues,
    [note.kind]: Option.getOrElse(Rec.get(progress.issues, note.kind), () => NONE) + note.count,
  },
  providerFailure: choose(
    note.kind === "provider",
    Option.orElse(progress.providerFailure, () => note.message),
    progress.providerFailure,
  ),
  stopped: progress.stopped || Arr.contains(STOPPING, note.kind),
});

export const issue = (retrieval: Retrieval, kind: string): Effect.Effect<void> =>
  updated(retrieval, (progress) => noted(progress, { kind, count: ONE, message: Option.none() }));

export const noteAll = (retrieval: Retrieval, notes: readonly Noted[]): Effect.Effect<void> =>
  updated(retrieval, (progress) =>
    Arr.reduce(notes, progress, (current, note) => noted(current, note)),
  );

export const failedWith = (retrieval: Retrieval, failure: EvaluationFailed): Effect.Effect<void> =>
  noteAll(retrieval, [{ kind: failure.kind, count: ONE, message: Option.some(failure.message) }]);

const remembered = (retrieval: Retrieval, snapshot: Snapshot): Effect.Effect<void> =>
  updated(retrieval, (progress) => ({
    ...progress,
    snapshots: { ...progress.snapshots, [snapshot.path]: snapshot },
  }));

export const snapshotAt = Effect.fn("snapshotAt")(function* snapshotAt(
  retrieval: Retrieval,
  path: string,
) {
  const known = Rec.get((yield* progressOf(retrieval)).snapshots, path);
  if (Option.isSome(known)) {
    return known;
  }
  const result = yield* retrieval.reader.readSnapshot(path);
  if (result.kind === "issue") {
    yield* issue(retrieval, result.issue);
  }
  if (result.kind !== "ok") {
    return Option.none<Snapshot>();
  }
  yield* remembered(retrieval, result.snapshot);
  return Option.some(result.snapshot);
});
