import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decide, readsStyleNow, styleRead } from "./lib/require-style.ts";

const input: unknown = JSON.parse(readFileSync(0, "utf8"));
const record = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
const toolName = typeof record["tool_name"] === "string" ? record["tool_name"] : "";
const session = typeof record["session_id"] === "string" ? record["session_id"] : "";
const transcript = typeof record["transcript_path"] === "string" ? record["transcript_path"] : "";

const marker = join(tmpdir(), "mstyle-read", session);

const remember = (): void => {
  if (session === "") return;
  mkdirSync(join(tmpdir(), "mstyle-read"), { recursive: true });
  writeFileSync(marker, "");
};

if (readsStyleNow(toolName, record["tool_input"])) remember();

const read = (): boolean => {
  if (session !== "" && existsSync(marker)) return true;
  if (transcript === "" || !existsSync(transcript)) return false;
  if (!styleRead(readFileSync(transcript, "utf8"))) return false;
  remember();
  return true;
};

const denial = decide(toolName, toolName === "Skill" || read());
if (denial !== undefined) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: denial.reason,
      },
    }),
  );
}
