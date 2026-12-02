import { Array as Arr, Effect, Record as Rec, Ref, pipe } from "effect";

import { choose } from "#/hooks/choose.ts";
import { explore } from "#/jevgrep/anchor.ts";
import type { Evaluator } from "#/jevgrep/evaluator.ts";
import type { Reader } from "#/jevgrep/filesystem.ts";
import { finishedFiles } from "#/jevgrep/final-stages.ts";
import { repositoryContext } from "#/jevgrep/repository-context.ts";
import { EMPTY_PROGRESS, progressOf } from "#/jevgrep/retrieval-state.ts";
import type { RetrievalResult, Status } from "#/jevgrep/types.ts";

export const retrieve = Effect.fn("retrieve")(function* retrieve(
  reader: Reader,
  query: string,
  evaluator: Evaluator,
) {
  const retrieval = { query, reader, evaluator, progress: yield* Ref.make(EMPTY_PROGRESS) };
  yield* explore(retrieval);
  const files = yield* finishedFiles(retrieval);
  const context = yield* repositoryContext(reader, files);
  const end = yield* progressOf(retrieval);
  const warnings = yield* evaluator.cacheIssues;
  return {
    root: reader.root,
    query,
    status: choose<Status>(Rec.isEmptyRecord(end.issues), "complete", "incomplete"),
    files,
    issues: pipe(
      Rec.toEntries(end.issues),
      Arr.map(([kind, count]) => ({ kind, count })),
    ),
    warnings,
    providerFailure: end.providerFailure,
    repositoryContext: context,
  } satisfies RetrievalResult;
});
