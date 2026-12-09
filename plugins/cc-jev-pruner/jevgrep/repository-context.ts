import { Array as Arr, Effect, String as Str, pipe } from "effect";

import { choose } from "#hooks/index.ts";
import type { Reader } from "#jevgrep/filesystem.ts";
import type { FileEvidence, RepositoryContext } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-repository-context.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-repository-context.instructions */
const INSTRUCTIONS = "AGENTS.md";

const ancestors = (path: string): readonly string[] => {
  const parts = Arr.dropRight(Str.split("/")(path), ONE);
  return Arr.makeBy(parts.length, (index) => Arr.join(Arr.take(parts, index + ONE), "/"));
};

const instructionPath = (directory: string): string =>
  choose(Str.isEmpty(directory), INSTRUCTIONS, `${directory}/${INSTRUCTIONS}`);

export const repositoryContext = Effect.fn("repositoryContext")(function* repositoryContext(
  reader: Reader,
  files: readonly FileEvidence[],
) {
  const directories = Arr.dedupe([
    "",
    ...pipe(
      files,
      Arr.flatMap((file) => ancestors(file.path)),
    ),
  ]);
  const admissions = yield* Effect.forEach(
    directories,
    (directory) => {
      const path = instructionPath(directory);
      return reader.admit(path, true).pipe(Effect.map((admission) => ({ path, admission })));
    },
    { concurrency: 1 },
  );
  return {
    instructionFiles: pipe(
      admissions,
      Arr.filter(({ admission }) => admission.kind === "eligible" && !admission.directory),
      Arr.map(({ path }) => path),
    ),
    lookupIncomplete: pipe(
      admissions,
      Arr.some(
        ({ admission }) =>
          admission.kind === "issue" ||
          (admission.kind === "excluded" && admission.reason !== "missing"),
      ),
    ),
  } satisfies RepositoryContext;
});
