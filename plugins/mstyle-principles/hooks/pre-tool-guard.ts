import { defineHook, runHook } from "@r_masseater/cc-effect-hooks";
import type { HookOutput as Answer } from "@r_masseater/cc-effect-hooks";
import { sessionSwitchedOn } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Schema } from "effect";

import { SESSIONS_DIR, decide, touchesPrinciple } from "./lib/principle-guard.ts";
import type { HookOutput, ToolCall } from "./lib/principle-guard.ts";

const decodeFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

const decided = Effect.fn("decided")(function* decided(call: ToolCall, session: string) {
  if (!touchesPrinciple(call)) {
    return Option.none<HookOutput>();
  }
  const opened = yield* sessionSwitchedOn(SESSIONS_DIR, session);
  return decide(call, opened);
});

/** @internal */
export const preToolGuard = defineHook({
  entry: import.meta.url,
  on: {
    PreToolUse: {
      matcher: String.raw`^(Bash|Write|Edit|MultiEdit|NotebookEdit)$|^mcp__.*github.*__(create_or_update_file|delete_file|push_files)$`,
    },
  },
  timeout: 10,
  run: (input) => {
    const call = {
      toolName: input.tool_name,
      toolInput: Option.getOrElse(decodeFields(input.tool_input), () => ({})),
    };
    return decided(call, input.session_id).pipe(
      Effect.map(Option.getOrElse((): Answer<"PreToolUse"> => ({}))),
    );
  },
});

if (import.meta.main) {
  runHook(preToolGuard, "mstyle-principles");
}
