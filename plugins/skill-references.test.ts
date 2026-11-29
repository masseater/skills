import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";

const hub = "masseater-style";
const roots = [
  path.resolve(import.meta.dirname, "masseater-skills", "skills"),
  path.resolve(import.meta.dirname, "cogload", "skills"),
  path.resolve(import.meta.dirname, "cross-similar-code", "skills"),
];
const rootOf = new Map(
  roots.flatMap((root) => {
    return readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(path.join(root, entry.name, "SKILL.md")))
      .map((entry) => [entry.name, root] as const);
  }),
);
const skills = [...rootOf.keys()].sort();
const skillsRoot = (skill: string): string => rootOf.get(skill) ?? "";
const others = skills.filter((skill) => skill !== hub);
const hubText = readFileSync(path.join(skillsRoot(hub), hub, "SKILL.md"), "utf8");

function markdownOf(skill: string): string[] {
  return readdirSync(path.join(skillsRoot(skill), skill), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .map((file) => path.join(skill, file));
}

function names(text: string, skill: string): boolean {
  return new RegExp(`(?<![\\w/.@#-])${skill}(?![\\w/#-]|\\.[a-z])`).test(text);
}

describe("skill references", () => {
  it("has the hub", () => {
    expect(skills).toContain(hub);
  });

  it("lists every skill in the hub", () => {
    expect(others.filter((skill) => !names(hubText, skill))).toEqual([]);
  });

  it("names only existing skills in the hub", () => {
    const written = [...hubText.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)*)`(?!\]\()/g)].map((match) => match[1]);
    expect(written.length).toBeGreaterThan(0);
    expect(written.filter((name) => !skills.includes(name))).toEqual([]);
  });

  it.each(others)("%s names no skill other than the hub", (skill) => {
    const found = markdownOf(skill).flatMap((file) => {
      const text = readFileSync(path.join(skillsRoot(skill), file), "utf8");
      return others.filter((other) => other !== skill && names(text, other)).map((other) => `${file}: ${other}`);
    });
    expect(found).toEqual([]);
  });
});

const commandRoots = [
  { plugin: "masseater-skills", dir: path.resolve(import.meta.dirname, "masseater-skills", "commands") },
  { plugin: "cogload", dir: path.resolve(import.meta.dirname, "cogload", "commands") },
];
const qualifiedSkills = new Set(
  [
    ["masseater-skills", path.resolve(import.meta.dirname, "masseater-skills", "skills")],
    ["cogload", path.resolve(import.meta.dirname, "cogload", "skills")],
    ["cross-similar-code", path.resolve(import.meta.dirname, "cross-similar-code", "skills")],
  ].flatMap(([plugin, root]) =>
    readdirSync(root as string, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${plugin}:${entry.name}`),
  ),
);
const commands = commandRoots.flatMap(({ plugin, dir }) =>
  readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => ({ plugin, name: file.slice(0, -".md".length), text: readFileSync(path.join(dir, file), "utf8") })),
);

describe.each(commands)("command $plugin:$name", ({ plugin, name, text }) => {
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";

  it("has a description and is only called by the owner", () => {
    expect(frontmatter).toMatch(/^description: \S/m);
    expect(frontmatter).toMatch(/^disable-model-invocation: true$/m);
  });

  it("does not share its name with a skill of its plugin, because the skill would hide it", () => {
    expect(qualifiedSkills.has(`${plugin}:${name}`)).toBe(false);
  });

  const body = text.replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = body.split("\n").filter((line) => line.trim() !== "" && !line.startsWith("# "));

  it("is a request the owner would type, not a procedure: at most 4 lines and no list", () => {
    expect(lines.length).toBeLessThanOrEqual(4);
    expect(lines.filter((line) => /^\s*([-*]|\d+\.)\s/.test(line))).toEqual([]);
  });

  it("names no tool or command, because the means belong to the skill", () => {
    expect(`${frontmatter}\n${body}`).not.toMatch(/ツール|\bgh\b|\bgit\b|\bcurl\b|\bclaude\b|\bvp\b|\bbun\b/);
  });

  it("names the skills it calls as plugin:skill and every one exists", () => {
    const called = [...text.matchAll(/`([a-z0-9-]+:[a-z0-9-]+)`/g)].map((match) => match[1] ?? "");
    expect(called.length).toBeGreaterThan(0);
    expect(called.filter((skill) => !qualifiedSkills.has(skill))).toEqual([]);
  });
});
