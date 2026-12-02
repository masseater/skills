import { readFileSync } from "node:fs";
import { findSkills, matchListing, skillRoots, type Listed } from "./lib/catalog.ts";
import { readShown, recordShown, stateDirectory } from "./lib/state.ts";
import { contextOf, pick, queryOf } from "./lib/suggest.ts";
import { readSessionFile } from "./lib/transcript.ts";

function main(): void {
  const input: unknown = JSON.parse(readFileSync(0, "utf8"));
  if (typeof input !== "object" || input === null) return;
  const record = input as Record<string, unknown>;
  const query = queryOf(record);
  if (query === null) return;
  const session = typeof record["session_id"] === "string" ? record["session_id"] : "unknown";
  const cwd = typeof record["cwd"] === "string" ? record["cwd"] : process.cwd();
  const transcript = typeof record["transcript_path"] === "string" ? record["transcript_path"] : "";
  const view = readSessionFile(transcript);
  const found = findSkills(skillRoots(cwd)).filter((skill) => skill.invocable);
  const skills: Listed[] =
    view.listed.length > 0
      ? matchListing(found, view.listed)
      : found.map((skill) => ({ ...skill, listed: skill.name }));
  const directory = stateDirectory();
  const shown = readShown(directory, session);
  const hits = pick(
    skills,
    query,
    (skill) => shown.has(skill.listed) || view.used.has(skill.listed) || view.used.has(skill.name),
  );
  if (hits.length === 0) return;
  for (const hit of hits) shown.add(hit.item.listed);
  recordShown(directory, session, shown, {
    at: new Date().toISOString(),
    session,
    trigger: query.trigger,
    skills: hits.map((hit) => ({ name: hit.item.listed, score: Number(hit.score.toFixed(2)) })),
  });
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: record["hook_event_name"],
        additionalContext: contextOf(hits),
      },
    }),
  );
}

try {
  main();
} catch {
  process.exitCode = 0;
}
