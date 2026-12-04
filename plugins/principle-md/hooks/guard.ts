import { defineHook, deny, runHook } from "@r_masseater/cc-effect-hooks";
import { sessionSwitchedOn } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect } from "effect";

import { toolCallOf } from "./lib/input.ts";
import { DENY_REASON, SESSIONS_DIR, touchesPrinciple } from "./lib/principle.ts";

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
      if (yield* sessionSwitchedOn(SESSIONS_DIR, input.session_id)) {
        return {};
      }
      return deny(DENY_REASON);
    }),
});

if (import.meta.main) {
  runHook(guard, "principle-md");
}
