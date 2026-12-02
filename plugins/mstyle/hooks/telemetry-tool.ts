import { readFileSync } from "node:fs";

import { append } from "./lib/spool.ts";
import { destinationOf, toolEvent } from "./lib/telemetry.ts";

try {
  if (destinationOf(process.env) !== undefined) {
    const input: unknown = JSON.parse(readFileSync(0, "utf8"));
    const record =
      typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
    const session = typeof record.session_id === "string" ? record.session_id : "";
    const event = toolEvent(record, new Date().toISOString());
    if (session !== "" && event !== undefined) {append(session, event);}
  }
} catch (error) {
  process.stderr.write(`mstyle telemetry: ${String(error)}\n`);
}
