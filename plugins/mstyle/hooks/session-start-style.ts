import { readFileSync } from "node:fs";

import { principlesPresent } from "./lib/principles-present.ts";
import { readEntry, startOutput } from "./lib/session-start.ts";
import { append } from "./lib/spool.ts";
import { STYLE_SKILL } from "./lib/style-check.ts";
import { destinationOf } from "./lib/telemetry.ts";

const principles = principlesPresent(process.env);
const entry = readEntry();
process.stdout.write(JSON.stringify(startOutput(principles, entry)));

try {
  if (principles && destinationOf(process.env) !== undefined) {
    const input: unknown = JSON.parse(readFileSync(0, "utf8"));
    const record =
      typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
    const session = typeof record.session_id === "string" ? record.session_id : "";
    const source = typeof record.source === "string" ? record.source : "";
    if (session !== "") {
      append(session, {
        at: new Date().toISOString(),
        kind: "injected",
        name: STYLE_SKILL,
        sha: entry.sha,
        source,
      });
    }
  }
} catch (error) {
  process.stderr.write(`mstyle telemetry: ${String(error)}\n`);
}
