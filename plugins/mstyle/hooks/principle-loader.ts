import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cacheRootOf } from "@r_masseater/masseater-utils/plugin-kit";
import { isObject, isString } from "effect/Predicate";
import { instruction, LOADED_SEGMENTS, principleOf } from "./lib/principle-loader.ts";

const input: unknown = JSON.parse(readFileSync(0, "utf8"));
const record = isObject(input) ? input : {};
const sessionId = isString(record["session_id"]) ? path.basename(record["session_id"]) : "";
const toolInput = isObject(record["tool_input"]) ? record["tool_input"] : {};
const filePath = toolInput["file_path"] ?? toolInput["notebook_path"];
const principle = isString(filePath) ? principleOf(filePath, existsSync) : undefined;

if (sessionId !== "" && principle !== undefined) {
  const root = await cacheRootOf(LOADED_SEGMENTS);
  const ledger = path.join(root, sessionId);
  const loaded = existsSync(ledger) ? readFileSync(ledger, "utf8").split("\n") : [];
  if (!loaded.includes(principle)) {
    mkdirSync(root, { recursive: true });
    appendFileSync(ledger, `${principle}\n`);
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: instruction(principle) },
      }),
    );
  }
}
