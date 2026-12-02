import { rank, type Hit } from "./bm25.ts";
import type { Listed, Skill } from "./catalog.ts";

export type Trigger = "prompt" | "tool";

interface Policy {
  readonly limit: number;
  readonly minimum: number;
  readonly ratio: number;
}

export const POLICIES: Readonly<Record<Trigger, Policy>> = {
  prompt: { limit: 3, minimum: 12, ratio: 0.6 },
  tool: { limit: 1, minimum: 25, ratio: 1 },
};

const DESCRIPTION_CHARS = 120;
const QUERY_CHARS = 4000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

const HARNESS_BLOCKS =
  /<(system-reminder|system-note|task-notification|local-command-stdout)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g;

function promptWords(prompt: string): string {
  return prompt.replace(HARNESS_BLOCKS, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function commandWords(command: string): string {
  const head = command.split("\n", 1)[0] ?? "";
  return head.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, " ").slice(0, 400);
}

export interface Query {
  readonly trigger: Trigger;
  readonly text: string;
}

export function queryOf(input: Record<string, unknown>): Query | null {
  const event = input["hook_event_name"];
  if (event === "UserPromptSubmit") {
    const prompt = promptWords(text(input["prompt"]));
    if (prompt === "" || prompt.startsWith("/")) return null;
    return { trigger: "prompt", text: prompt.slice(0, QUERY_CHARS) };
  }
  if (event === "PostToolUse" || event === "PreToolUse") {
    const tool = input["tool_input"];
    if (!isRecord(tool)) return null;
    const parts = [
      text(tool["file_path"]),
      text(tool["notebook_path"]),
      text(tool["path"]),
      commandWords(text(tool["command"])),
    ].filter(Boolean);
    if (parts.length === 0) return null;
    return { trigger: "tool", text: parts.join(" ") };
  }
  return null;
}

export function pick<T extends Skill>(
  skills: readonly T[],
  query: Query,
  skip: (skill: T) => boolean,
): Hit<T>[] {
  const policy = POLICIES[query.trigger];
  const names = new Set<string>();
  const hits = rank(skills, query.text).filter((hit) => {
    if (skip(hit.item) || names.has(hit.item.name)) return false;
    names.add(hit.item.name);
    return true;
  });
  const top = hits[0]?.score ?? 0;
  if (top < policy.minimum) return [];
  return hits.filter((hit) => hit.score >= top * policy.ratio).slice(0, policy.limit);
}

function shorten(description: string): string {
  const flat = description.replace(/\s+/g, " ").trim();
  return flat.length <= DESCRIPTION_CHARS ? flat : `${flat.slice(0, DESCRIPTION_CHARS)}…`;
}

export function contextOf(hits: readonly Hit<Listed>[], described: ReadonlySet<string>): string {
  const names = hits.map((hit) => hit.item.listed).join(", ");
  const lines = hits
    .filter((hit) => !described.has(hit.item.listed))
    .map((hit) => `- ${hit.item.listed}: ${shorten(hit.item.description)}`);
  return [`skill-radar（関係しそうなスキル。合えば Skill ツールで読む）: ${names}`, ...lines].join("\n");
}
