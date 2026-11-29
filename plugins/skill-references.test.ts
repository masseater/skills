import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";

const hub = "masseater-style";
const ownerPrefix = "do-";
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
const others = skills.filter((skill) => skill !== hub && !skill.startsWith(ownerPrefix));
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

const pluginSkillRoots = [
  path.resolve(import.meta.dirname, "art-workflow", "skills"),
  path.resolve(import.meta.dirname, "cogload", "skills"),
  path.resolve(import.meta.dirname, "cross-similar-code", "skills"),
  path.resolve(import.meta.dirname, "masseater-skills", "skills"),
  path.resolve(import.meta.dirname, "oneshot-prompts", "skills"),
  path.resolve(import.meta.dirname, "plamo-ja", "skills"),
];
const entries = pluginSkillRoots.flatMap((root) =>
  readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(root, entry.name, "SKILL.md")))
    .map((entry) => {
      const text = readFileSync(path.join(root, entry.name, "SKILL.md"), "utf8");
      return {
        skill: entry.name,
        plugin: path.basename(path.dirname(root)),
        text,
        frontmatter: /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "",
      };
    }),
);
const qualifiedSkills = new Set(entries.map(({ plugin, skill }) => `${plugin}:${skill}`));

describe.each(entries)("skill $plugin:$skill", ({ skill, text, frontmatter }) => {
  const disabled = /^disable-model-invocation: true$/m.test(frontmatter);

  it(`has disable-model-invocation: true when its name starts with ${ownerPrefix}`, () => {
    expect(skill.startsWith(ownerPrefix) && !disabled, `${skill} starts with ${ownerPrefix} but the model can still invoke it`).toBe(false);
  });

  it(`starts with ${ownerPrefix} when it has disable-model-invocation: true`, () => {
    expect(disabled && !skill.startsWith(ownerPrefix), `${skill} is owner-only but its name does not start with ${ownerPrefix}`).toBe(false);
  });

  describe.runIf(skill.startsWith(ownerPrefix))("owner entry", () => {
    const body = text.replace(/^---\n[\s\S]*?\n---\n/, "");
    const lines = body.split("\n").filter((line) => line.trim() !== "" && !line.startsWith("# "));

    it("is a request the owner would type, not a procedure: at most 4 lines and no list", () => {
      expect(lines.length).toBeLessThanOrEqual(4);
      expect(lines.filter((line) => /^\s*([-*]|\d+\.)\s/.test(line))).toEqual([]);
    });

    it("names no tool or command, because the means belong to the skill", () => {
      expect(`${frontmatter}\n${body}`).not.toMatch(/ツール|\bgh\b|\bgit\b|\bcurl\b|\bclaude\b|\bvp\b|\bbun\b/);
    });

    it("names the skills it calls as plugin:skill, and every one exists and is not an owner entry", () => {
      const called = [...text.matchAll(/`([a-z0-9-]+:[a-z0-9-]+)`/g)].map((match) => match[1] ?? "");
      expect(called.length).toBeGreaterThan(0);
      expect(called.filter((name) => !qualifiedSkills.has(name) || name.split(":")[1]?.startsWith(ownerPrefix))).toEqual([]);
    });
  });
});
