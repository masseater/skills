import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Schema } from "effect";

import { HookInput, toolCallOf, transcriptOf } from "./lib/input.ts";
import { DENY_REASON, inPrincipleSession, touchesPrinciple } from "./lib/principle.ts";

const Denial = Schema.Struct({
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.Literal("PreToolUse"),
    permissionDecision: Schema.Literal("deny"),
    permissionDecisionReason: Schema.String,
  }),
});

runHook("principle-md")(
  Effect.gen(function* guard() {
    const input = yield* readHookInput(HookInput);
    if (!touchesPrinciple(toolCallOf(input))) {
      return;
    }
    const transcript = yield* transcriptOf(input);
    if (inPrincipleSession(transcript)) {
      return;
    }
    yield* writeHookOutput(Denial)({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: DENY_REASON,
      },
    });
  }),
);
