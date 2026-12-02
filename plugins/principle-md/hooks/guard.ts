import { DENY_REASON, inPrincipleSession, touchesPrinciple } from "./lib/principle.ts";
import { readHookInput } from "./lib/input.ts";

const input = readHookInput();

if (touchesPrinciple(input) && !inPrincipleSession(input.transcript())) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: DENY_REASON,
      },
    }),
  );
}
