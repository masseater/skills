import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { cacheRootOf } from "@r_masseater/masseater-utils/plugin-kit";
import { isObject, isString } from "effect/Predicate";

import { CACHE_SEGMENTS, decide } from "./lib/principle-guard.ts";

const input: unknown = JSON.parse(readFileSync(0, "utf8"));
const record = isObject(input) ? input : {};
const sessionId = isString(record["session_id"]) ? path.basename(record["session_id"]) : "";
const inPrincipleSession =
  sessionId !== "" && existsSync(path.join(await cacheRootOf(CACHE_SEGMENTS), sessionId));
const output = decide(
  {
    toolName: isString(record["tool_name"]) ? record["tool_name"] : "",
    toolInput: isObject(record["tool_input"]) ? record["tool_input"] : {},
  },
  inPrincipleSession,
);

if (output !== undefined) {
  process.stdout.write(JSON.stringify(output));
}
