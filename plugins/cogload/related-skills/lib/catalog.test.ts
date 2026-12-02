import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { findSkills, frontmatterOf, matchListing, skillRoots } from "./catalog.ts";

function write(root: string, relative: string, text: string): void {
  const file = path.join(root, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}

describe("frontmatterOf", () => {
  it("reads folded and quoted fields", () => {
    const { fields, body } = frontmatterOf(
      '---\nname: db\ndescription: >-\n  one\n  two\nhint: "x"\n---\n# body\n',
    );
    expect(fields).toEqual({ name: "db", description: "one two", hint: "x" });
    expect(body).toBe("# body\n");
  });
});

describe("findSkills and matchListing", () => {
  it("finds project, user and plugin skills and maps listed names to them", () => {
    const home = mkdtempSync(path.join(tmpdir(), "radar-home-"));
    const cwd = mkdtempSync(path.join(tmpdir(), "radar-cwd-"));
    write(cwd, "repo/.claude/skills/db/SKILL.md", "---\nname: db\ndescription: D1\n---\n");
    write(
      home,
      ".claude/skills/hidden/SKILL.md",
      "---\nname: hidden\ndisable-model-invocation: true\n---\n",
    );
    const install = path.join(home, "cache", "cogload");
    write(install, "skills/slides/SKILL.md", "---\nname: slides\ndescription: deck\n---\n");
    write(
      home,
      ".claude/plugins/installed_plugins.json",
      JSON.stringify({ plugins: { "cogload@m": [{ installPath: install }] } }),
    );
    const skills = findSkills(skillRoots(cwd, home));
    expect(skills.map((skill) => skill.name).sort()).toEqual(["db", "hidden", "slides"]);
    expect(skills.find((skill) => skill.name === "hidden")?.invocable).toBe(false);
    const listed = matchListing(skills, ["db", "cogload:slides", "missing"]);
    expect(listed.map((skill) => skill.listed)).toEqual(["db", "cogload:slides"]);
  });
});
