import { rank } from "../../../hooks/lib/bm25.ts";
import { findSkills, skillRoots, type Skill } from "../../../hooks/lib/catalog.ts";

const LIMIT = 10;

export function searchLines(skills: readonly Skill[], query: string, limit = LIMIT): string[] {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const hit of rank(skills, query)) {
    if (seen.has(hit.item.name)) continue;
    seen.add(hit.item.name);
    const description = hit.item.description.replace(/\s+/g, " ").slice(0, 160);
    lines.push(`${hit.score.toFixed(1)}\t${hit.item.name}\t${description}\t${hit.item.file}`);
    if (lines.length >= limit) break;
  }
  return lines;
}

if (import.meta.main) {
  const query = process.argv.slice(2).join(" ");
  const skills = findSkills(skillRoots(process.cwd())).filter((skill) => skill.invocable);
  const lines = searchLines(skills, query);
  process.stdout.write(lines.length === 0 ? "該当なし\n" : `${lines.join("\n")}\n`);
}
