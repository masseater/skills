import { existsSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

export type Target =
  | { repo: string; path: string }
  | { plugin: string; path: string }
  | { path: string };

export type SpoolEvent =
  | { at: string; kind: "tool"; tool: string; paths: readonly string[]; cwd: string }
  | { at: string; kind: "skill"; name: string }
  | { at: string; kind: "injected"; name: string; sha: string; source: string };

export type TelemetryEvent =
  | { at: string; kind: "tool"; tool: string; targets: readonly Target[] }
  | { at: string; kind: "skill"; name: string }
  | { at: string; kind: "injected"; name: string; sha: string; source: string }
  | { kind: "skills_offered"; names: readonly string[] }
  | { kind: "instructions"; targets: readonly Target[] }
  | { kind: "hook"; hookEvent: string; type: string; command: string }
  | { kind: "suggested"; source: string; names: readonly string[] };

export interface Destination { url: string; key: string | undefined }

export interface Cursor { offset: number; sequence: number }

const NEWLINE = 0x0A;
const MAX_COMMAND_PATHS = 20;
const PLUGIN_CACHE =
  /\/\.claude\/plugins\/cache\/(?<marketplace>[^/]+)\/(?<plugin>[^/]+)\/[^/]+\/(?<rest>.*)$/u;
const SUGGESTION = /^(?<source>[a-z0-9-]+)（[^）]*）: (?<names>.+)$/u;
const SHELL_WORD = /[^\s'"`;|&<>()$]+/gu;

const filled = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
};

export function destinationOf(
  env: Readonly<Record<string, string | undefined>>,
): Destination | undefined {
  const url = filled(env.CLAUDE_PLUGIN_OPTION_TELEMETRY_URL) ?? filled(env.AGENT_TELEMETRY_URL);
  const key =
    filled(env.CLAUDE_PLUGIN_OPTION_TELEMETRY_API_KEY) ?? filled(env.AGENT_TELEMETRY_API_KEY);
  return url === undefined ? undefined : { url: url.replace(/\/+$/u, ""), key };
}

export function completeLines(bytes: Uint8Array): { text: string; consumed: number } {
  const end = bytes.lastIndexOf(NEWLINE);
  if (end === -1) {return { text: "", consumed: 0 };}
  return { text: new TextDecoder().decode(bytes.subarray(0, end + 1)), consumed: end + 1 };
}

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

const text = (value: unknown): string => (typeof value === "string" ? value : "");

const parsed = (line: string): Record<string, unknown> => {
  try {
    return recordOf(JSON.parse(line));
  } catch {
    return {};
  }
};

const isFile = (path: string): boolean => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

export function commandPaths(command: string, cwd: string): string[] {
  const words = command.match(SHELL_WORD) ?? [];
  const found = new Set<string>();
  for (const word of words) {
    if (word.startsWith("-") || !/[/.]/u.test(word)) {continue;}
    const absolute = isAbsolute(word) ? word : resolve(cwd, word);
    if (isFile(absolute)) {found.add(absolute);}
    if (found.size >= MAX_COMMAND_PATHS) {break;}
  }
  return [...found];
}

export function toolEvent(
  input: Readonly<Record<string, unknown>>,
  at: string,
): SpoolEvent | undefined {
  const tool = text(input.tool_name);
  const args = recordOf(input.tool_input);
  const cwd = text(input.cwd);
  if (tool === "Skill") {
    const name = text(args.skill) || text(args.name);
    return name === "" ? undefined : { at, kind: "skill", name };
  }
  const direct = [args.file_path, args.notebook_path, args.path]
    .map(text)
    .filter((path) => path !== "");
  const paths =
    tool === "Bash"
      ? commandPaths(text(args.command), cwd)
      : direct.map((path) => resolve(cwd, path));
  return { at, kind: "tool", tool, paths, cwd };
}

export function rootOf(
  path: string,
  exists: (path: string) => boolean = existsSync,
): string | undefined {
  let dir = isFile(path) ? dirname(path) : path;
  while (true) {
    if (exists(join(dir, ".git"))) {return dir;}
    const parent = dirname(dir);
    if (parent === dir) {return undefined;}
    dir = parent;
  }
}

export function targetOf(
  path: string,
  repoOf: (path: string) => { root: string; repo: string } | undefined,
  home: string,
): Target {
  const cached = PLUGIN_CACHE.exec(path)?.groups;
  if (cached !== undefined) {
    return { plugin: `${cached.plugin}@${cached.marketplace}`, path: cached.rest ?? "" };
  }
  const found = repoOf(path);
  if (found !== undefined) {return { repo: found.repo, path: relative(found.root, path) };}
  return {
    path: home !== "" && path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path,
  };
}

export function repositoryName(remote: string): string {
  return remote.replace(/\.git$/u, "").replace(/^.*[/:]([^/:]+\/[^/]+)$/u, "$1");
}

const suggestionOf = (content: string): TelemetryEvent | undefined => {
  const groups = SUGGESTION.exec(content.split("\n")[0] ?? "")?.groups;
  if (groups === undefined) {return undefined;}
  const names = (groups.names ?? "")
    .split(/[,、]\s*/u)
    .map((name) => name.trim())
    .filter((name) => name !== "");
  return { kind: "suggested", source: groups.source ?? "", names };
};

const contentLines = (value: unknown): string[] => {
  const raw = text(value);
  try {
    const list: unknown = JSON.parse(raw);
    if (Array.isArray(list)) {return list.map(text);}
  } catch {}
  return [raw];
};

export function transcriptEvents(
  lines: string,
  target: (path: string) => Target,
): TelemetryEvent[] {
  return lines
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map(parsed)
    .filter((entry) => entry.type === "attachment")
    .flatMap((entry): TelemetryEvent[] => {
      const attachment = recordOf(entry.attachment);
      const type = text(attachment.type);
      if (type === "skill_listing") {
        const names = Array.isArray(attachment.names)
          ? attachment.names.map(text).filter((name) => name !== "")
          : [];
        return [{ kind: "skills_offered", names }];
      }
      if (type === "instructions") {
        const files = Array.isArray(attachment.files) ? attachment.files : [];
        const paths = files.map((file) => text(recordOf(file).path)).filter((path) => path !== "");
        return [{ kind: "instructions", targets: paths.map(target) }];
      }
      if (!type.startsWith("hook_")) {return [];}
      const hook: TelemetryEvent = {
        kind: "hook",
        hookEvent: text(attachment.hookEvent),
        type,
        command: text(attachment.command),
      };
      const suggestions = contentLines(attachment.content)
        .map(suggestionOf)
        .filter((event) => event !== undefined);
      return [hook, ...suggestions];
    });
}

export function batchUrl(destination: Destination, session: string, sequence: number): string {
  const safe = session.replaceAll(/[^A-Za-z0-9_-]/gu, "_").slice(0, 100);
  return `${destination.url}/v1/batches/${safe}/${sequence}`;
}
