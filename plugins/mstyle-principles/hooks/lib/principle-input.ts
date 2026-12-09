import { Effect, FileSystem, Option, pipe } from "effect";

import { directoriesOf, principleIn, rootMarkerIn } from "./principle-files.ts";
import type { Directory } from "./principle-files.ts";

/** @hime5 mstyle-principles.hooks.lib.principle-input.tool-use */
export type ToolUse = Readonly<{
  tool_input: Readonly<{ file_path?: string; notebook_path?: string }>;
}>;

export const filePathOf = ({ tool_input }: ToolUse): string =>
  pipe(
    Option.fromUndefinedOr(tool_input.file_path),
    Option.orElse(() => Option.fromUndefinedOr(tool_input.notebook_path)),
    Option.getOrElse(() => ""),
  );

/** @internal */
export const transcriptOf = Effect.fn("transcriptOf")(function* transcriptOf(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readFileString(file).pipe(Effect.orElseSucceed(() => ""));
});

const directoryAt = Effect.fn("directoryAt")(function* directoryAt(path: string) {
  const fs = yield* FileSystem.FileSystem;
  const principle = yield* fs.exists(principleIn(path)).pipe(Effect.orElseSucceed(() => false));
  const root = yield* fs.exists(rootMarkerIn(path)).pipe(Effect.orElseSucceed(() => false));
  return { path, principle, root } satisfies Directory;
});

/** @internal */
export const directoriesAbove = (
  filePath: string,
): Effect.Effect<readonly Directory[], never, FileSystem.FileSystem> =>
  Effect.forEach(directoriesOf(filePath), directoryAt, { concurrency: "unbounded" });
