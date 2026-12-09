import { defineHook, deny, runHook } from "@r_masseater/agent-effect-plugins";
import { Effect, Option, Schema } from "effect";

import { transcriptSwitchedOn, ENTRY_COMMANDS, REASON, touchesPrinciple } from "./lib/index.ts";

const decodeFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

/**
 * @hime5 mstyle-principles.hooks.pre-tool-guard.pre-tool-guard
 * @internal
 */
export const preToolGuard = defineHook({
  entry: import.meta.url,
  on: {
    PreToolUse: {
      matcher: String.raw`^(Bash|Write|Edit|MultiEdit|NotebookEdit)$|^mcp__.*github.*__(create_or_update_file|delete_file|push_files)$`,
    },
  },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* guarding() {
      const call = {
        toolName: input.tool_name,
        toolInput: Option.getOrElse(decodeFields(input.tool_input), () => ({})),
      };
      if (!touchesPrinciple(call)) {
        return {};
      }
      if (yield* transcriptSwitchedOn(input.transcript_path, ENTRY_COMMANDS)) {
        return {};
      }
      return deny(REASON);
    }),
});

if (import.meta.main) {
  runHook(preToolGuard, "mstyle-principles");
}
