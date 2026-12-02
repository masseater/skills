import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Effect, Schema, String as Str, pipe } from "effect";

import { HookInput, directoriesAbove, toolCallOf, transcriptOf } from "./lib/input.ts";
import { instruction, principlesOf } from "./lib/principle.ts";

const Context = Schema.Struct({
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.Literal("PostToolUse"),
    additionalContext: Schema.String,
  }),
});

const unreadPrinciples = Effect.fn("unreadPrinciples")(function* unreadPrinciples(
  input: typeof HookInput.Type,
) {
  const { filePath } = toolCallOf(input);
  const directories = yield* directoriesAbove(filePath);
  const principles = principlesOf(filePath, directories);
  if (!Arr.isReadonlyArrayNonEmpty(principles)) {
    return [];
  }
  const transcript = yield* transcriptOf(input);
  return pipe(
    principles,
    Arr.filter((principle) => !Str.includes(principle)(transcript)),
  );
});

runHook("principle-md")(
  Effect.gen(function* loader() {
    const input = yield* readHookInput(HookInput);
    const unread = yield* unreadPrinciples(input);
    if (!Arr.isReadonlyArrayNonEmpty(unread)) {
      return;
    }
    yield* writeHookOutput(Context)({
      hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: instruction(unread) },
    });
  }),
);
