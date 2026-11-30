import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const pluginsRoot = import.meta.dirname;

export type SkillEntry = {
  skill: string;
  plugin: string;
  dir: string;
  text: string;
  frontmatter: string;
};

export const pluginNames = readdirSync(pluginsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(path.join(pluginsRoot, entry.name, ".claude-plugin/plugin.json")))
  .map((entry) => entry.name)
  .sort();

export const skillEntries: SkillEntry[] = pluginNames.flatMap((plugin) => {
  const root = path.join(pluginsRoot, plugin, "skills");
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(root, entry.name, "SKILL.md")))
    .map((entry) => {
      const dir = path.join(root, entry.name);
      const text = readFileSync(path.join(dir, "SKILL.md"), "utf8");
      return {
        skill: entry.name,
        plugin,
        dir,
        text,
        frontmatter: /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "",
      };
    });
});

export const skillNames = skillEntries.map(({ skill }) => skill).sort();

export function namesSkill(text: string, skill: string): boolean {
  const pattern = skill.includes("-")
    ? `(?<![\\w/.@#-])${skill}(?![\\w/#-]|\\.[a-z])`
    : `\`${skill}\`(?!\\]\\()`;
  return new RegExp(pattern).test(text);
}
