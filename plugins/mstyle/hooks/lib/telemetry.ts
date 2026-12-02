export type TelemetryEvent =
  | { kind: "skills_offered"; names: readonly string[] }
  | { kind: "skill_invoked"; name: string }
  | { kind: "file_read"; path: string }
  | { kind: "instructions_loaded"; paths: readonly string[] }
  | {
      kind: "hook_output";
      type: string;
      hookEvent: string;
      hookName: string;
      command: string;
      excerpt: string;
    };

export type Destination = { url: string; key: string };

export type Cursor = { offset: number; sequence: number };

const EXCERPT = 300;
const NEWLINE = 0x0a;
const RULE_FILE = /(?:^|\/)(?:SKILL\.md|AGENTS\.md|CLAUDE\.md)$|\/skills\/[^/]+\/(?:usecases|references)\//u;

const filled = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
};

export function destinationOf(env: Readonly<Record<string, string | undefined>>): Destination | undefined {
  const url = filled(env.CLAUDE_PLUGIN_OPTION_TELEMETRY_URL) ?? filled(env.AGENT_TELEMETRY_URL);
  const key = filled(env.CLAUDE_PLUGIN_OPTION_TELEMETRY_API_KEY) ?? filled(env.AGENT_TELEMETRY_API_KEY);
  return url === undefined || key === undefined ? undefined : { url: url.replace(/\/+$/u, ""), key };
}

export function completeLines(bytes: Uint8Array): { text: string; consumed: number } {
  const end = bytes.lastIndexOf(NEWLINE);
  if (end < 0) return { text: "", consumed: 0 };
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

const fromAttachment = (attachment: Record<string, unknown>): TelemetryEvent[] => {
  const type = text(attachment.type);
  if (type === "skill_listing") {
    const names = Array.isArray(attachment.names) ? attachment.names.filter((name) => typeof name === "string") : [];
    return [{ kind: "skills_offered", names }];
  }
  if (type === "instructions") {
    const files = Array.isArray(attachment.files) ? attachment.files : [];
    return [{ kind: "instructions_loaded", paths: files.map((file) => text(recordOf(file).path)).filter((path) => path !== "") }];
  }
  if (type.startsWith("hook_")) {
    const body = text(attachment.content) || text(attachment.stdout) || text(attachment.stderr);
    return [
      {
        kind: "hook_output",
        type,
        hookEvent: text(attachment.hookEvent),
        hookName: text(attachment.hookName),
        command: text(attachment.command),
        excerpt: body.slice(0, EXCERPT),
      },
    ];
  }
  return [];
};

const fromToolUse = (block: Record<string, unknown>): TelemetryEvent[] => {
  const input = recordOf(block.input);
  if (block.name === "Skill") {
    const name = text(input.skill) || text(input.name);
    return name === "" ? [] : [{ kind: "skill_invoked", name }];
  }
  if (block.name === "Read") {
    const path = text(input.file_path);
    return RULE_FILE.test(path) ? [{ kind: "file_read", path }] : [];
  }
  return [];
};

export function eventsOf(lines: string): TelemetryEvent[] {
  return lines
    .split("\n")
    .filter((line) => line.trim() !== "")
    .flatMap((line) => {
      const entry = parsed(line);
      if (entry.type === "attachment") return fromAttachment(recordOf(entry.attachment));
      if (entry.type !== "assistant") return [];
      const content = recordOf(entry.message).content;
      return Array.isArray(content)
        ? content.map(recordOf).filter((block) => block.type === "tool_use").flatMap(fromToolUse)
        : [];
    });
}

export function batchUrl(destination: Destination, session: string, sequence: number): string {
  const safe = session.replace(/[^A-Za-z0-9_-]/gu, "_").slice(0, 100);
  return `${destination.url}/v1/batches/${safe}/${sequence}`;
}
