import { Array as Arr, Effect, Option, Record as Rec, Ref, pipe } from "effect";

import { localCallContext } from "#jevgrep/call-context.ts";
import type { CallContext } from "#jevgrep/call-context.ts";
import { initialFiles, selectEvidence } from "#jevgrep/final-select.ts";
import type { Assessment, Final, Stage } from "#jevgrep/final-select.ts";
import { sortedCandidates } from "#jevgrep/probe.ts";
import { fileAssessmentRequest } from "#jevgrep/requests.ts";
import { failedWith, progressOf, snapshotAt } from "#jevgrep/retrieval-state.ts";
import type { Retrieval } from "#jevgrep/retrieval-state.ts";
import { selectTestBodies } from "#jevgrep/test-body-selection.ts";
import type { TestChange } from "#jevgrep/test-body-selection.ts";
import { emptyEvidence } from "#jevgrep/types.ts";
import type { Candidate, FileEvidence } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-final-stages.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-final-stages.workers */
const WORKERS = 32;
/** @hime5 cc-jev-pruner.jevgrep-final-stages.role-above */
const ROLE_ABOVE = 0.5;
/** @hime5 cc-jev-pruner.jevgrep-final-stages.priority */
const PRIORITY = "priority";
/** @hime5 cc-jev-pruner.jevgrep-final-stages.test */
const TEST = "test";

const assess = Effect.fn("assess")(function* assess(stage: Stage, candidate: Candidate) {
  const { retrieval } = stage;
  const preview = Rec.get((yield* progressOf(retrieval)).previews, candidate.path);
  if (Option.isNone(preview)) {
    return;
  }
  const request = fileAssessmentRequest(retrieval.query, candidate.path, preview.value);
  yield* retrieval.evaluator.evaluate(request, false).pipe(
    Effect.flatMap((answers) =>
      Ref.update(stage.final, (final) => ({
        ...final,
        assessments: {
          ...final.assessments,
          [candidate.path]: {
            labels: pipe(
              Rec.toEntries(answers),
              Arr.filter(([role, value]) => role !== PRIORITY && value > ROLE_ABOVE),
              Arr.map(([role]) => role),
            ),
            priority: Option.getOrElse(Rec.get(answers, PRIORITY), () => NONE),
          },
        },
      })),
    ),
    Effect.catchTag("EvaluationFailed", (failure) => failedWith(retrieval, failure)),
  );
});

const assessAll = Effect.fn("assessAll")(function* assessAll(stage: Stage) {
  yield* Effect.forEach(stage.ordered, (candidate) => assess(stage, candidate), {
    concurrency: WORKERS,
    discard: true,
  });
});

const isTest = (labels: readonly string[]): boolean => Arr.contains(labels, TEST);

const withTestView = (file: FileEvidence, assessment: Option.Option<Assessment>): FileEvidence => {
  if (!Option.exists(assessment, (found) => isTest(found.labels))) {
    return file;
  }
  return {
    ...file,
    presentationExcerpts: Option.orElse(
      file.selectedPresentationExcerpts,
      () => file.presentationExcerpts,
    ),
    presentationSelected: Option.some(file.selected),
  };
};

const withFound = (
  viewed: FileEvidence,
  context: Option.Option<CallContext>,
  assessment: Option.Option<Assessment>,
): FileEvidence => ({
  ...viewed,
  ...Option.match(context, {
    onNone: () => ({}),
    onSome: (found) => ({
      presentationExcerpts: Option.some(found.presentationExcerpts),
      callLeads: found.callLeads,
    }),
  }),
  ...Option.match(assessment, {
    onNone: () => ({}),
    onSome: (found) => ({ roles: found.labels, priority: Option.some(found.priority) }),
  }),
});

const withCalls = Effect.fn("withCalls")(function* withCalls(stage: Stage, candidate: Candidate) {
  const final = yield* Ref.get(stage.final);
  const file = Rec.get(final.files, candidate.path);
  const snapshot = yield* snapshotAt(stage.retrieval, candidate.path);
  if (Option.isNone(file) || Option.isNone(snapshot) || file.value.sourceOmitted) {
    return;
  }
  const assessment = Rec.get(final.assessments, candidate.path);
  const viewed = withTestView(file.value, assessment);
  const context = yield* localCallContext(snapshot.value, viewed);
  const updated = withFound(viewed, context, assessment);
  yield* Ref.update(stage.final, (current) => ({
    ...current,
    files: { ...current.files, [candidate.path]: updated },
  }));
});

const applied = (
  files: Readonly<Record<string, FileEvidence>>,
  change: TestChange,
): Readonly<Record<string, FileEvidence>> =>
  Option.match(Rec.get(files, change.path), {
    onNone: () => files,
    onSome: (file) => ({
      ...files,
      [change.path]: {
        ...file,
        presentationExcerpts: Option.some(change.presentationExcerpts),
        presentationSelected: Option.some(change.presentationSelected),
      },
    }),
  });

const testInputs = Effect.fn("testInputs")(function* testInputs(stage: Stage) {
  const final = yield* Ref.get(stage.final);
  const tests = pipe(
    Rec.values(final.files),
    Arr.filter((file) => !file.sourceOmitted && isTest(file.roles)),
  );
  const inputs = yield* Effect.forEach(
    tests,
    (file) =>
      snapshotAt(stage.retrieval, file.path).pipe(
        Effect.map(Option.map((snapshot) => ({ snapshot, file }))),
      ),
    { concurrency: 1 },
  );
  return Arr.getSomes(inputs);
});

const trimTests = Effect.fn("trimTests")(function* trimTests(stage: Stage) {
  const { retrieval } = stage;
  const inputs = yield* testInputs(stage);
  yield* selectTestBodies(retrieval.query, inputs, retrieval.evaluator).pipe(
    Effect.flatMap((changes) =>
      Ref.update(stage.final, (final) => ({
        ...final,
        files: Arr.reduce(changes, final.files, applied),
      })),
    ),
    Effect.catchTag("EvaluationFailed", (failure) => failedWith(retrieval, failure)),
  );
});

const finalStages = Effect.fn("finalStages")(function* finalStages(stage: Stage) {
  yield* Effect.all([selectEvidence(stage), assessAll(stage)], { concurrency: 2, discard: true });
  yield* Effect.forEach(stage.ordered, (candidate) => withCalls(stage, candidate), {
    concurrency: WORKERS,
    discard: true,
  });
  yield* trimTests(stage);
});

export const finishedFiles = Effect.fn("finishedFiles")(function* finishedFiles(
  retrieval: Retrieval,
) {
  const found = yield* progressOf(retrieval);
  const ordered = Rec.values(found.candidates);
  const final = yield* Ref.make<Final>({
    files: initialFiles(found, ordered),
    selectedPaths: {},
    assessments: {},
  });
  yield* finalStages({ retrieval, ordered, final });
  const { files } = yield* Ref.get(final);
  return pipe(
    sortedCandidates(found.candidates),
    Arr.map((candidate) =>
      Option.getOrElse(Rec.get(files, candidate.path), () => emptyEvidence(candidate)),
    ),
  );
});
