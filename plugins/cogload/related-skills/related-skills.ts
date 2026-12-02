import { readFileSync } from "node:fs";

import type { Hit } from "./lib/bm25.ts";
import { findSkills, matchListing, skillRoots } from './lib/catalog.ts';
import type { Listed } from './lib/catalog.ts';
import { startIndexing } from "./lib/indexer.ts";
import { readShown, recordShown, stateDirectory } from "./lib/state.ts";
import { contextOf, pick, queryOf } from './lib/suggest.ts';
import type { Query } from './lib/suggest.ts';
import { readSessionFile } from "./lib/transcript.ts";
import { missing, pickSemantic, readVectors } from "./lib/vectors.ts";

const QUERY_TIMEOUT_MILLIS = 3000;

function field(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value : "";
}

async function semantic(
  skills: readonly Listed[],
  query: Query,
  directory: string,
  skip: (skill: Listed) => boolean,
): Promise<Hit<Listed>[] | null> {
  if (query.trigger !== "prompt") {return null;}
  const vectors = readVectors(directory);
  if (vectors.size === 0 || missing(skills, vectors).length > 0) {return null;}
  const { asQuery, embed, status } = await import("@r_masseater/masseater-utils/model-server");
  const server = await status({});
  if (!server.running) {return null;}
  const [vector] = await embed({
    texts: [asQuery(query.text)],
    timeoutMillis: QUERY_TIMEOUT_MILLIS,
  });
  return vector === undefined ? null : pickSemantic(skills, vectors, vector, skip);
}

async function main(): Promise<void> {
  const record: unknown = JSON.parse(readFileSync(0, "utf8"));
  if (typeof record !== "object" || record === null) {return;}
  const input = record as Record<string, unknown>;
  const cwd = field(input, "cwd") || process.cwd();
  const directory = stateDirectory();
  if (input["hook_event_name"] === "SessionStart") {
    startIndexing(directory, cwd);
    return;
  }
  const query = queryOf(input);
  if (query === null) {return;}
  const session = field(input, "session_id") || "unknown";
  const view = readSessionFile(field(input, "transcript_path"));
  const found = findSkills(skillRoots(cwd)).filter((skill) => skill.invocable);
  const skills: Listed[] =
    view.listed.length > 0
      ? matchListing(found, view.listed)
      : found.map((skill) => ({ ...skill, listed: skill.name }));
  const shown = readShown(directory, session);
  const skip = (skill: Listed): boolean =>
    shown.has(skill.listed) || view.used.has(skill.listed) || view.used.has(skill.name);
  if (query.trigger === "prompt" && missing(skills, readVectors(directory)).length > 0) {
    startIndexing(directory, cwd);
  }
  const hits =
    (await semantic(skills, query, directory, skip).catch(() => null)) ?? pick(skills, query, skip);
  if (hits.length === 0) {return;}
  for (const hit of hits) {shown.add(hit.item.listed);}
  recordShown(directory, session, shown);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: input["hook_event_name"],
        additionalContext: contextOf(hits, view.described),
      },
    }),
  );
}

await main().catch(() => {});
