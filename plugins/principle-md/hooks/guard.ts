import { defineHook, deny, runHook } from "@r_masseater/cc-effect-hooks";
import { Effect } from "effect";

import { toolCallOf, transcriptOf } from "./lib/input.ts";
import { DENY_REASON, inPrincipleSession, touchesPrinciple } from "./lib/principle.ts";

/** @internal */
export const guard = defineHook({
  entry: import.meta.url,
  on: { PreToolUse: { tools: ["Bash", "Write", "Edit", "NotebookEdit"] } },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* guarding() {
      if (!touchesPrinciple(toolCallOf(input))) {
        return {};
      }
      const transcript = yield* transcriptOf(input.transcript_path);
      if (inPrincipleSession(transcript)) {
        return {};
      }
      return deny(DENY_REASON);
    }),
});

if (import.meta.main) {
  runHook(guard, "principle-md");
}
