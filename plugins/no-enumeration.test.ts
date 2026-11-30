import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";

import { END, START } from "../maintenance/bin/readme-skills.ts";
import { namesSkill, pluginNames, skillNames } from "./skills.test.support.ts";

const root = path.resolve(import.meta.dirname, "..");
const MOST_NAMES_IN_A_LINE = 3;
const LONGEST_ROW_RUN = 4;
const MOST_VALUES_FOR_A_FLAG = 2;
const generatedFiles = new Set([".claude-plugin/marketplace.json"]);

type Finding = { line: number; reason: string };

function inFence(lines: string[]): boolean[] {
  let open = false;
  return lines.map((line) => {
    if (/^\s*```/.test(line)) {
      open = !open;
      return true;
    }
    return open;
  });
}

function inGeneratedBlock(lines: string[]): boolean[] {
  let open = false;
  return lines.map((line) => {
    if (line.includes(START)) open = true;
    const inside = open;
    if (line.includes(END)) open = false;
    return inside;
  });
}

function namesPerLine(lines: string[], entities: string[]): Finding[] {
  return lines.flatMap((line, index) => {
    const named = entities.filter((entity) => namesSkill(line, entity));
    return named.length > MOST_NAMES_IN_A_LINE
      ? [{ line: index + 1, reason: `names ${named.length} skills or plugins in one line (${named.join(", ")}); derive the set from the directories or the frontmatter instead` }]
      : [];
  });
}

function startsWithEntity(line: string, entities: string[]): boolean {
  const row = /^\s*(?:[-*]|\d+\.|\|)\s*`?\/?(?:[a-z0-9-]+:)?([a-z0-9-]+)/.exec(line);
  return row !== null && entities.includes(row[1] ?? "");
}

function rowRuns(lines: string[], entities: string[]): Finding[] {
  const found: Finding[] = [];
  let run = 0;
  lines.forEach((line, index) => {
    run = startsWithEntity(line, entities) ? run + 1 : 0;
    if (run === LONGEST_ROW_RUN + 1) {
      found.push({
        line: index + 1,
        reason: `${LONGEST_ROW_RUN + 1} or more rows in a row each start with a skill or plugin name; that table or list grows with every skill, so derive it`,
      });
    }
  });
  return found;
}

function repeatedFlags(lines: string[]): Finding[] {
  return lines.flatMap((line, index) => {
    const values = new Map<string, Set<string>>();
    for (const match of line.matchAll(/(--[a-z][a-z-]*)[ =]([^\s-][^\s]*)/g)) {
      const flag = match[1] ?? "";
      values.set(flag, (values.get(flag) ?? new Set<string>()).add(match[2] ?? ""));
    }
    return [...values]
      .filter(([, seen]) => seen.size > MOST_VALUES_FOR_A_FLAG)
      .map(([flag, seen]) => ({
        line: index + 1,
        reason: `${flag} is given ${seen.size} different values by hand (${[...seen].join(", ")}); take the values from where they are defined`,
      }));
  });
}

function namesInArrays(text: string, entities: string[]): Finding[] {
  return [...text.matchAll(/\[([^[\]{}]*)\]/g)].flatMap((array) => {
    const elements = (array[1] ?? "").split(/,(?![^()]*\))/);
    const named = elements.filter((element) => entities.some((entity) => new RegExp(`["'\`]${entity}["'\`]`).test(element)));
    return named.length > MOST_NAMES_IN_A_LINE
      ? [{ line: text.slice(0, array.index).split("\n").length, reason: `an array lists ${named.length} skills or plugins by name; read the directories instead` }]
      : [];
  });
}

function enumerationSignals(file: string, text: string, entities: string[]): Finding[] {
  const lines = text.split("\n");
  if (file.endsWith(".md")) {
    const fenced = inFence(lines);
    const generated = inGeneratedBlock(lines);
    const prose = lines.map((line, index) => (fenced[index] || generated[index] ? "" : line));
    return [...namesPerLine(prose, entities), ...rowRuns(prose, entities), ...repeatedFlags(lines)];
  }
  return [...namesInArrays(text, entities), ...repeatedFlags(lines)];
}

describe("enumerationSignals", () => {
  const entities = ["alpha-check", "beta-check", "gamma-check", "delta-check", "epsilon-check", "cogload", "masseater-skills"];

  it("flags a line that names many skills", () => {
    const text = "run `alpha-check`、`beta-check`、`gamma-check` and `delta-check` in this order";
    expect(enumerationSignals("SKILL.md", text, entities)).not.toEqual([]);
  });

  it("passes a line that names a few skills", () => {
    const text = "`alpha-check` follows `beta-check` and `gamma-check`";
    expect(enumerationSignals("SKILL.md", text, entities)).toEqual([]);
  });

  it("flags a table with a row for every skill", () => {
    const rows = entities.slice(0, 5).map((entity) => `| \`/p:${entity}\` | text |`);
    expect(enumerationSignals("README.md", ["| a | b |", ...rows].join("\n"), entities)).not.toEqual([]);
  });

  it("flags a list with an item for every skill", () => {
    const items = entities.slice(0, 5).map((entity) => `- ${entity}: text`);
    expect(enumerationSignals("README.md", items.join("\n"), entities)).not.toEqual([]);
  });

  it("passes a short list of skills", () => {
    const items = entities.slice(0, 2).map((entity) => `- ${entity}: text`);
    expect(enumerationSignals("README.md", items.join("\n"), entities)).toEqual([]);
  });

  it("flags a flag repeated with a different value each time, in prose and in a code block", () => {
    const command = ["tool", ...["one", "two", "three"].flatMap((value) => ["--server", value]), "--seed 1"].join(" ");
    expect(enumerationSignals("usecase.md", `\`${command}\``, entities)).not.toEqual([]);
    expect(enumerationSignals("usecase.md", ["```sh", command, "```"].join("\n"), entities)).not.toEqual([]);
  });

  it("passes a flag given one value, and a flag repeated for a value that changes", () => {
    expect(enumerationSignals("usecase.md", "tool --server <name> --seed 1", entities)).toEqual([]);
    expect(enumerationSignals("usecase.md", "tool --server one --server two", entities)).toEqual([]);
  });

  it("ignores a generated block, which the README test keeps in step with the skills", () => {
    const rows = entities.slice(0, 5).map((entity) => `| \`/p:${entity}\` | text |`);
    const text = [START, ...rows, END].join("\n");
    expect(enumerationSignals("README.md", text, entities)).toEqual([]);
  });

  it("ignores skill names inside a code block when counting names per line", () => {
    const text = ["```", "alpha-check beta-check gamma-check delta-check", "```"].join("\n");
    expect(enumerationSignals("SKILL.md", text, entities)).toEqual([]);
  });

  it("flags an array that lists many plugins, as strings or as paths built from them", () => {
    const strings = 'const roots = ["alpha-check", "beta-check", "gamma-check", "delta-check"];';
    const paths = 'const roots = [join(dir, "alpha-check"), join(dir, "beta-check"), join(dir, "gamma-check"), join(dir, "delta-check")];';
    expect(enumerationSignals("list.test.ts", strings, entities)).not.toEqual([]);
    expect(enumerationSignals("list.test.ts", paths, entities)).not.toEqual([]);
  });

  it("passes an array that names a few plugins, and a rule table keyed by something else", () => {
    expect(enumerationSignals("few.test.ts", 'const roots = ["alpha-check", "beta-check"];', entities)).toEqual([]);
    const table = "const rules = [{ skill: 'alpha-check' }, { skill: 'beta-check' }, { skill: 'gamma-check' }, { skill: 'delta-check' }];";
    expect(enumerationSignals("table.ts", table, entities)).toEqual([]);
  });
});

const tracked = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\0")
  .filter((file) => /\.(md|ts|tsx)$/.test(file) && !generatedFiles.has(file) && existsSync(path.join(root, file)));
const entities = [...new Set([...skillNames, ...pluginNames])];

describe("hand-maintained enumerations", () => {
  it("finds the files to check", () => {
    expect(tracked.length).toBeGreaterThan(0);
    expect(entities.length).toBeGreaterThan(0);
  });

  it("has none in the repository", () => {
    const found = tracked.flatMap((file) =>
      enumerationSignals(file, readFileSync(path.join(root, file), "utf8"), entities).map(
        (finding) => `${file}:${finding.line}: ${finding.reason}`,
      ),
    );
    expect(found).toEqual([]);
  });
});
