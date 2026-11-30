import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "skills-ref";

export const START = "<!-- skills:generated -->";
export const END = "<!-- /skills:generated -->";

export type SkillRow = {
  plugin: string;
  name: string;
  hint: string;
  scene: string;
  target: string;
};

const FIRST_SENTENCE = /^[\s\S]*?(?:。|\.(?=\s|$))/;
const CALLED_SKILL = /`([a-z0-9-]+:[a-z0-9-]+)`/;

export function skillRows(pluginDir: string): SkillRow[] {
  const root = path.join(pluginDir, "skills");
  if (!existsSync(root)) return [];
  const plugin = path.basename(pluginDir);
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(root, entry.name, "SKILL.md")))
    .map((entry) => {
      const [fields, body] = parseFrontmatter(readFileSync(path.join(root, entry.name, "SKILL.md"), "utf8"));
      const description = String(fields.description ?? "").trim();
      return {
        plugin,
        name: entry.name,
        hint: String(fields["argument-hint"] ?? ""),
        scene: FIRST_SENTENCE.exec(description)?.[0] ?? description,
        target: fields["disable-model-invocation"] === true ? (CALLED_SKILL.exec(body)?.[1] ?? "") : "",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const cell = (text: string): string => text.replaceAll("|", "\\|").replaceAll("\n", " ");

export function skillsTable(rows: readonly SkillRow[]): string {
  const lines = rows.map((row) => {
    const call = `\`/${row.plugin}:${row.name}${row.hint === "" ? "" : ` ${row.hint}`}\``;
    return `| ${cell(call)} | ${cell(row.scene)} | ${row.target === "" ? "" : `\`${row.target}\``} |`;
  });
  return ["| 呼び出し | 使う場面 | 本体のスキル |", "| --- | --- | --- |", ...lines].join("\n");
}

export function withSkillsTable(readme: string, table: string): string {
  const block = `${START}\n${table}\n${END}`;
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start !== -1 && end > start) {
    return `${readme.slice(0, start)}${block}${readme.slice(end + END.length)}`;
  }
  return `${readme.trimEnd()}\n\n## スキル\n\n${block}\n`;
}

export function pluginDirs(pluginsRoot: string): string[] {
  return readdirSync(pluginsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(pluginsRoot, entry.name, "skills")))
    .map((entry) => path.join(pluginsRoot, entry.name))
    .sort();
}

export function syncReadmes(pluginsRoot: string): string[] {
  return pluginDirs(pluginsRoot).flatMap((dir) => {
    const file = path.join(dir, "README.md");
    const current = existsSync(file) ? readFileSync(file, "utf8") : "";
    const next = withSkillsTable(current, skillsTable(skillRows(dir)));
    if (next === current) return [];
    writeFileSync(file, next);
    return [file];
  });
}

if (process.argv[1] === import.meta.filename) {
  const changed = syncReadmes(path.resolve(import.meta.dirname, "..", "..", "plugins"));
  console.log(changed.length === 0 ? "READMEs are up to date" : `updated ${changed.map((file) => path.relative(process.cwd(), file)).join(", ")}`);
}
