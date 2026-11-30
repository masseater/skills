import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { END, pluginDirs, skillRows, skillsTable, START, syncReadmes, withSkillsTable } from "./readme-skills.ts";

const pluginsRoot = path.resolve(import.meta.dirname, "..", "..", "plugins");
let work: string;

function writeSkill(plugin: string, name: string, frontmatter: string, body: string): void {
  const dir = path.join(work, plugin, "skills", name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "SKILL.md"), `---\nname: ${name}\n${frontmatter}\n---\n\n${body}\n`);
}

beforeAll(() => {
  work = mkdtempSync(path.join(tmpdir(), "readme-skills-"));
  writeSkill("sample", "build", "description: Build the site. Use when the site changes.", "# build");
  writeSkill(
    "sample",
    "do-build",
    'description: サイトを作る。何度でも呼べる。\nargument-hint: "[名前]"\ndisable-model-invocation: true',
    "# do-build\n\nサイトを作る（`sample:build`）。",
  );
  writeFileSync(path.join(work, "sample", "README.md"), "# sample\n\n説明。\n");
});

afterAll(() => {
  rmSync(work, { recursive: true, force: true });
});

describe("skillRows", () => {
  it("reads every skill of the plugin, in name order, with the first sentence of its description", () => {
    const rows = skillRows(path.join(work, "sample"));
    expect(rows.map((row) => [row.name, row.scene])).toEqual([
      ["build", "Build the site."],
      ["do-build", "サイトを作る。"],
    ]);
  });

  it("gives an owner entry its argument hint and the skill it calls", () => {
    const entry = skillRows(path.join(work, "sample")).find((row) => row.name === "do-build");
    expect(entry).toMatchObject({ hint: "[名前]", target: "sample:build" });
  });
});

describe("skillsTable", () => {
  it("renders one row per skill", () => {
    const table = skillsTable(skillRows(path.join(work, "sample")));
    expect(table.split("\n")).toEqual([
      "| 呼び出し | 使う場面 | 本体のスキル |",
      "| --- | --- | --- |",
      "| `/sample:build` | Build the site. |  |",
      "| `/sample:do-build [名前]` | サイトを作る。 | `sample:build` |",
    ]);
  });
});

describe("withSkillsTable", () => {
  it("appends a section when the README has no generated block", () => {
    const next = withSkillsTable("# p\n", "TABLE");
    expect(next).toBe(`# p\n\n## スキル\n\n${START}\nTABLE\n${END}\n`);
  });

  it("replaces only the generated block", () => {
    const text = `# p\n\n## スキル\n\n${START}\nOLD\n${END}\n\n## 続き\n`;
    expect(withSkillsTable(text, "NEW")).toBe(`# p\n\n## スキル\n\n${START}\nNEW\n${END}\n\n## 続き\n`);
  });

  it("leaves a current README unchanged", () => {
    const once = withSkillsTable("# p\n", "TABLE");
    expect(withSkillsTable(once, "TABLE")).toBe(once);
  });
});

describe("syncReadmes", () => {
  it("writes the table into the README of each plugin with skills, and reports nothing the second time", () => {
    expect(syncReadmes(work)).toHaveLength(1);
    expect(readFileSync(path.join(work, "sample", "README.md"), "utf8")).toContain("`/sample:do-build [名前]`");
    expect(syncReadmes(work)).toEqual([]);
  });
});

describe("the READMEs of this repository", () => {
  it.each(pluginDirs(pluginsRoot))("%s lists its skills as generated", (dir) => {
    const file = path.join(dir, "README.md");
    expect(existsSync(file), `${file} is missing`).toBe(true);
    const current = readFileSync(file, "utf8");
    expect(
      withSkillsTable(current, skillsTable(skillRows(dir))),
      "run `node maintenance/bin/readme-skills.ts` to regenerate the skills table",
    ).toBe(current);
  });
});
