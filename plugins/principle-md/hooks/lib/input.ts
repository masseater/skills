import { Effect, FileSystem, Option, pipe } from "effect";

import { directoriesOf, principleIn, rootMarkerIn } from "./principle.ts";
import type { Directory, ToolCall } from "./principle.ts";

/** The part of a tool call that says which file or command it touches. */
export type ToolUse = Readonly<{
  tool_name: string;
  tool_input: Readonly<{ file_path?: string; notebook_path?: string; command?: string }>;
}>;

export const toolCallOf = ({ tool_name, tool_input }: ToolUse): ToolCall => ({
  toolName: tool_name,
  filePath: pipe(
    Option.fromUndefinedOr(tool_input.file_path),
    Option.orElse(() => Option.fromUndefinedOr(tool_input.notebook_path)),
    Option.getOrElse(() => ""),
  ),
  command: tool_input.command ?? "",
});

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
