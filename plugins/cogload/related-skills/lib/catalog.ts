import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

export interface Skill {
  readonly name: string;
  readonly description: string;
  readonly body: string;
  readonly file: string;
  readonly invocable: boolean;
}

const SKIP = new Set([".git", "node_modules", "dist", "build", ".cache"]);
const MAX_DEPTH = 5;

export function frontmatterOf(text: string): { fields: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (match === null) {return { fields: {}, body: text };}
  const fields: Record<string, string> = {};
  let key: string | null = null;
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const head = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
    if (head !== null) {
      key = head[1] ?? "";
      const value = head[2] ?? "";
      fields[key] = /^[>|][-+]?$/.test(value) ? "" : value;
    } else if (key !== null && /^\s+\S/.test(line)) {
      fields[key] = `${fields[key] ?? ""} ${line.trim()}`.trim();
    }
  }
  for (const [name, value] of Object.entries(fields)) {
    fields[name] = value.replace(/^(["'])([\s\S]*)\1$/, "$2");
  }
  return { fields, body: text.slice(match[0].length) };
}

export function skillOf(file: string): Skill | null {
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return null;
  }
  const { fields, body } = frontmatterOf(text);
  const name = fields["name"] || path.basename(path.dirname(file));
  return {
    name,
    description: fields["description"] ?? "",
    body,
    file,
    invocable: fields["disable-model-invocation"] !== "true",
  };
}

function walk(directory: string, depth: number, seen: Set<string>, found: string[]): void {
  let real: string;
  try {
    real = realpathSync(directory);
  } catch {
    return;
  }
  if (seen.has(real)) {return;}
  seen.add(real);
  const skillFile = path.join(directory, "SKILL.md");
  if (existsSync(skillFile)) {
    found.push(skillFile);
    return;
  }
  if (depth >= MAX_DEPTH) {return;}
  let entries: string[];
  try {
    entries = readdirSync(directory);
  } catch {
    return;
  }
  for (const entry of entries) {
    if (SKIP.has(entry)) {continue;}
    const child = path.join(directory, entry);
    try {
      if (statSync(child).isDirectory()) {walk(child, depth + 1, seen, found);}
    } catch {
      continue;
    }
  }
}

function pluginRoots(home: string): string[] {
  const roots: string[] = [];
  try {
    const installed: unknown = JSON.parse(
      readFileSync(path.join(home, ".claude", "plugins", "installed_plugins.json"), "utf8"),
    );
    const {plugins} = (installed as { plugins?: Record<string, { installPath?: unknown }[]> });
    for (const entries of Object.values(plugins ?? {})) {
      for (const entry of entries) {
        if (typeof entry.installPath === "string")
          {roots.push(path.join(entry.installPath, "skills"));}
      }
    }
  } catch {
    return roots;
  }
  return roots;
}

function projectRoots(directory: string): string[] {
  const roots: string[] = [];
  const candidates = [directory];
  try {
    for (const entry of readdirSync(directory)) {
      if (!entry.startsWith(".")) {candidates.push(path.join(directory, entry));}
    }
  } catch {
    return [path.join(directory, ".claude", "skills")];
  }
  for (const candidate of candidates) {roots.push(path.join(candidate, ".claude", "skills"));}
  return roots;
}

export function skillRoots(cwd: string, home = homedir()): string[] {
  const roots = [
    ...projectRoots(cwd),
    path.join(home, ".claude", "skills"),
    path.join(home, ".claude", "plugins", "synced"),
    ...pluginRoots(home),
  ];
  const extra = process.env["COGLOAD_SKILL_ROOTS"];
  if (extra) {roots.push(...extra.split(path.delimiter).filter(Boolean));}
  return roots;
}

export function findSkills(roots: readonly string[]): Skill[] {
  const files: string[] = [];
  const seen = new Set<string>();
  for (const root of roots) {walk(root, 0, seen, files);}
  const skills: Skill[] = [];
  for (const file of files) {
    const skill = skillOf(file);
    if (skill !== null) {skills.push(skill);}
  }
  return skills;
}

function baseName(listed: string): string {
  const colon = listed.lastIndexOf(":");
  return colon === -1 ? listed : listed.slice(colon + 1);
}

export interface Listed extends Skill {
  readonly listed: string;
}

export function matchListing(skills: readonly Skill[], names: readonly string[]): Listed[] {
  const byName = new Map<string, Skill[]>();
  for (const skill of skills) {
    const group = byName.get(skill.name) ?? [];
    group.push(skill);
    byName.set(skill.name, group);
  }
  const listed: Listed[] = [];
  for (const name of names) {
    const group = byName.get(baseName(name));
    if (group === undefined) {continue;}
    const prefix = name.includes(":") ? name.slice(0, name.lastIndexOf(":")) : null;
    const pick =
      (prefix === null ? undefined : group.find((skill) => skill.file.includes(`/${prefix}/`))) ??
      group[0];
    if (pick !== undefined) {listed.push({ ...pick, listed: name });}
  }
  return listed;
}
