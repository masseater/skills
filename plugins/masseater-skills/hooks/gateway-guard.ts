import { readFileSync } from "node:fs";
import { decide } from "./lib/gateway-guard.ts";

const input: unknown = JSON.parse(readFileSync(0, "utf8"));
const record =
  typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
const toolInput =
  typeof record.tool_input === "object" && record.tool_input !== null
    ? (record.tool_input as Record<string, unknown>)
    : {};
const output = decide({
  toolName: typeof record.tool_name === "string" ? record.tool_name : "",
  toolInput,
});
if (output !== undefined) process.stdout.write(JSON.stringify(output));
