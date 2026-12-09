import { addContext, defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Effect, String as Str, pipe } from "effect";

import {
  instruction,
  principlesOf,
  directoriesAbove,
  filePathOf,
  transcriptOf,
} from "./lib/index.ts";
import type { ToolUse } from "./lib/index.ts";

const unreadPrinciples = Effect.fn("unreadPrinciples")(function* unreadPrinciples(
  input: ToolUse & Readonly<{ transcript_path: string }>,
) {
  const filePath = filePathOf(input);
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

/**
 * @hime5 mstyle-principles.hooks.principle-loader.principle-loader
 * @internal
 */
export const principleLoader = defineHook({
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
  runHook(principleLoader, "mstyle-principles");
}
