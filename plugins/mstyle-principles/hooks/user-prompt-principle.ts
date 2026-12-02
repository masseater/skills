import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { cacheRootOf } from "@r_masseater/masseater-utils/plugin-kit";
import { isObject, isString } from "effect/Predicate";

import { CACHE_SEGMENTS, opensPrincipleSession } from "./lib/principle-guard.ts";

const input: unknown = JSON.parse(readFileSync(0, "utf8"));
const record = isObject(input) ? input : {};
const sessionId = isString(record["session_id"]) ? record["session_id"] : "";
const prompt = isString(record["prompt"]) ? record["prompt"] : "";

if (sessionId !== "" && opensPrincipleSession(prompt)) {
  const root = await cacheRootOf(CACHE_SEGMENTS);
  mkdirSync(root, { recursive: true });
  writeFileSync(path.join(root, path.basename(sessionId)), new Date().toISOString());
}
