import { Effect, FileSystem, Option, Schema, pipe } from "effect";

import { directoriesOf, principleIn, rootMarkerIn } from "./principle.ts";
import type { Directory, ToolCall } from "./principle.ts";

const ToolInput = Schema.Struct({
  file_path: Schema.optional(Schema.String),
  notebook_path: Schema.optional(Schema.String),
  command: Schema.optional(Schema.String),
});

export const HookInput = Schema.Struct({
  tool_name: Schema.String,
  tool_input: ToolInput,
  transcript_path: Schema.optional(Schema.String),
});

export type HookInputType = typeof HookInput.Type;

export const toolCallOf = ({ tool_name, tool_input }: HookInputType): ToolCall => ({
  toolName: tool_name,
  filePath: pipe(
    Option.fromUndefinedOr(tool_input.file_path),
    Option.orElse(() => Option.fromUndefinedOr(tool_input.notebook_path)),
    Option.getOrElse(() => ""),
  ),
  command: tool_input.command ?? "",
});

/** @internal */
export const transcriptOf = Effect.fn("transcriptOf")(function* transcriptOf(input: HookInputType) {
  const fs = yield* FileSystem.FileSystem;
  return yield* pipe(
    Option.fromUndefinedOr(input.transcript_path),
    Option.match({
      onNone: () => Effect.succeed(""),
      onSome: (file) => fs.readFileString(file).pipe(Effect.orElseSucceed(() => "")),
    }),
  );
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
