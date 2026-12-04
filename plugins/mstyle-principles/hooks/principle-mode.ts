import { defineHook, runHook } from "@r_masseater/cc-effect-hooks";
import { followOwnerSwitch } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect } from "effect";

import { ENTRY_COMMANDS, SESSIONS_DIR } from "./lib/principle-guard.ts";

/** @internal */
export const principleMode = defineHook({
  entry: import.meta.url,
  on: { UserPromptSubmit: {} },
  timeout: 10,
  run: (input) => followOwnerSwitch(input, SESSIONS_DIR, ENTRY_COMMANDS).pipe(Effect.as({})),
});

if (import.meta.main) {
  runHook(principleMode, "mstyle-principles");
}
