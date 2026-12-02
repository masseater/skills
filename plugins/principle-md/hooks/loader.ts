import { existsSync } from "node:fs";
import { instruction, principlesOf } from "./lib/principle.ts";
import { readHookInput } from "./lib/input.ts";

const input = readHookInput();
const principles = principlesOf(input.filePath, existsSync);
const transcript = principles.length === 0 ? "" : input.transcript();
const unread = principles.filter((principle) => !transcript.includes(principle));

if (unread.length > 0) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: instruction(unread) },
    }),
  );
}
