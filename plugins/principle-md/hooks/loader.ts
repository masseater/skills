import { addContext, defineHook, runHook } from "@r_masseater/cc-effect-hooks";
import { Array as Arr, Effect, String as Str, pipe } from "effect";

import { directoriesAbove, toolCallOf, transcriptOf } from "./lib/input.ts";
import type { ToolUse } from "./lib/input.ts";
import { instruction, principlesOf } from "./lib/principle.ts";

const unreadPrinciples = Effect.fn("unreadPrinciples")(function* unreadPrinciples(
  input: ToolUse & Readonly<{ transcript_path: string }>,
) {
  const { filePath } = toolCallOf(input);
  const directories = yield* directoriesAbove(filePath);
  const principles = principlesOf(filePath, directories);
  if (!Arr.isReadonlyArrayNonEmpty(principles)) {
    return [];
  }
  const transcript = yield* transcriptOf(input.transcript_path);
  return pipe(
    principles,
    Arr.filter((principle) => !Str.includes(principle)(transcript)),
  );
});

/** @internal */
export const loader = defineHook({
  entry: import.meta.url,
  on: { PostToolUse: { tools: ["Read", "Write", "Edit", "NotebookEdit"] } },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* loading() {
      const unread = yield* unreadPrinciples(input);
      if (!Arr.isReadonlyArrayNonEmpty(unread)) {
        return {};
      }
      return addContext("PostToolUse", instruction(unread));
    }),
});

if (import.meta.main) {
  runHook(loader, "principle-md");
}
