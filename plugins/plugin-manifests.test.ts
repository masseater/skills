import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { claude as runClaude } from "./claude-cli.test.support.ts";

interface NpmSource { source: "npm"; package: string }
interface MarketplaceEntry { name: string; source: string | NpmSource }
interface LocalEntry { name: string; source: string }
interface Marketplace { name: string; plugins: MarketplaceEntry[] }
interface Finding { warnings: { path: string; message: string }[] }

const root = path.resolve(import.meta.dirname, "..");
const marketplace: Marketplace = JSON.parse(
  readFileSync(path.join(root, ".claude-plugin/marketplace.json"), "utf8"),
);
const localPlugins = marketplace.plugins.filter(
  (p): p is LocalEntry => typeof p.source === "string",
);
const tracked = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  {
    cwd: root,
    encoding: "utf8",
  },
)
  .split("\0")
  .filter((f) => f !== "" && existsSync(path.join(root, f)));

let work: string;
let repo: string;
let env: NodeJS.ProcessEnv;

const claude = (args: string[]) => runClaude(args, { cwd: repo, env });

function listed(details: string, kind: string): string[] {
  const line = details.split("\n").find((l) => l.trimStart().startsWith(`${kind} (`));
  if (line === undefined) {return [];}
  const names = line.replace(/^\s*\S+ \(\d+\)\s*/, "").trim();
  return names === "" ? [] : names.split(", ").sort();
}

beforeAll(() => {
  work = mkdtempSync(path.join(tmpdir(), "plugin-manifests-"));
  repo = path.join(work, "repo");
  for (const file of tracked) {
    mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    cpSync(path.join(root, file), path.join(repo, file), { verbatimSymlinks: true });
  }
  env = { ...process.env, CLAUDE_CONFIG_DIR: path.join(work, "config") };
  const added = claude(["plugin", "marketplace", "add", repo]);
  expect(added.status, added.output).toBe(0);
});

afterAll(() => {
  rmSync(work, { recursive: true, force: true });
});

describe("marketplace", () => {
  it("passes claude plugin validate with no warning but the description msch does not generate and the version plugins leave out", () => {
    const result = claude(["plugin", "validate", ".", "--json"]);
    expect(result.status, result.output).toBe(0);
    const report: { manifest: Finding; contents: Finding[] } = JSON.parse(result.output);
    const warnings = [report.manifest, ...report.contents].flatMap((entry) =>
      entry.warnings.map((warning) => `${warning.path}: ${warning.message}`),
    );
    const unexpected = warnings.filter(
      (warning) =>
        !warning.startsWith("description: No marketplace description") &&
        !warning.includes("No version specified"),
    );
    expect(unexpected, result.output).toEqual([]);
  });

  describe.each(localPlugins)("$name", ({ name, source }) => {
    it("passes claude plugin validate with no warning but the missing version", () => {
      const result = claude(["plugin", "validate", source, "--json"]);
      expect(result.status, result.output).toBe(0);
      const report: { manifest: Finding; contents: Finding[] } = JSON.parse(result.output);
      const warnings = [report.manifest, ...report.contents].flatMap((entry) =>
        entry.warnings.map((warning) => `${warning.path}: ${warning.message}`),
      );
      const unexpected = warnings.filter((warning) => !warning.includes("No version specified"));
      expect(unexpected, result.output).toEqual([]);
    });

    it("installs from the marketplace", () => {
      const result = claude([
        "plugin",
        "install",
        `${name}@${marketplace.name}`,
        "--scope",
        "user",
      ]);
      expect(result.status, result.output).toBe(0);
    });
  });
});

describe.each(localPlugins)("$name contents", ({ name, source }) => {
  it("loads every skill and every agent in the plugin", () => {
    const pluginRoot = path.join(root, source);
    const installed = claude([
      "plugin",
      "install",
      `${name}@${marketplace.name}`,
      "--scope",
      "user",
    ]);
    expect(installed.status, installed.output).toBe(0);
    const details = claude(["plugin", "details", `${name}@${marketplace.name}`]);
    expect(details.status, details.output).toBe(0);

    const namesIn = (
      directory: string,
      isEntry: (entry: Dirent) => boolean,
      strip: (entry: string) => string,
    ) => {
      const dir = path.join(pluginRoot, directory);
      return (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [])
        .filter(isEntry)
        .map((entry) => strip(entry.name));
    };
    const skills = [
      ...namesIn(
        "skills",
        (entry) =>
          entry.isDirectory() &&
          existsSync(path.join(pluginRoot, "skills", entry.name, "SKILL.md")),
        (entry) => entry,
      ),
      ...namesIn(
        "commands",
        (entry) => entry.name.endsWith(".md"),
        (entry) => entry.slice(0, -".md".length),
      ),
    ].sort();
    const agents = namesIn(
      "agents",
      (entry) => entry.name.endsWith(".md"),
      (entry) => entry.slice(0, -".md".length),
    ).sort();

    expect(listed(details.output, "Skills"), details.output).toEqual(skills);
    expect(listed(details.output, "Agents"), details.output).toEqual(agents);
  });
});
