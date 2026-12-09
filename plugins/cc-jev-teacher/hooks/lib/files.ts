import { Array as Arr, Effect, FileSystem, Path, String as Str, pipe } from "effect";

import type { Repository } from "./repository.ts";

/** @hime5 cc-jev-teacher.hooks-lib-files.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cc-jev-teacher.hooks-lib-files.first */
const FIRST = 0;

/** @internal */
export const existing = Effect.fn("existing")(function* existing(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.exists(file).pipe(Effect.orElseSucceed(() => false));
});

/** @internal */
export const readText = Effect.fn("readText")(function* readText(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readFileString(file).pipe(Effect.orElseSucceed(() => ""));
});

const sectionOf = Effect.fn("sectionOf")(function* sectionOf(root: string, file: string) {
  const path = yield* Path.Path;
  const absolute = path.join(root, file);
  const present = yield* existing(absolute);
  if (!present) {
    return [];
  }
  const text = yield* readText(absolute);
  return [`# ${file}\n${text}`];
});

/** @internal */
export const sectionsOf = Effect.fn("sectionsOf")(function* sectionsOf(
  repository: Repository,
  files: readonly string[],
  limit: number,
) {
  const sections = yield* Effect.forEach(
    files,
    (file) => sectionOf(repository.root, file),
    sequential,
  );
  return pipe(Arr.flatten(sections), Arr.join("\n\n"), Str.slice(FIRST, limit));
});

/** @internal */
export const matchingSections = (
  repository: Repository,
  pattern: RegExp,
  limit: number,
): Effect.Effect<string, never, FileSystem.FileSystem | Path.Path> =>
  sectionsOf(
    repository,
    pipe(
      repository.files,
      Arr.filter((file) => pattern.test(file)),
    ),
    limit,
  );
