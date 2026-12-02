import { readFileSync } from "node:fs";

export interface SessionView {
  readonly listed: readonly string[];
  readonly used: ReadonlySet<string>;
  readonly described: ReadonlySet<string>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function namesOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((name): name is string => typeof name === "string");
  return [];
}

function strip(name: string): string {
  return name.replace(/^\//, "").trim();
}

function collectUsed(content: unknown, used: Set<string>): void {
  if (typeof content === "string") {
    for (const match of content.matchAll(/<command-name>([^<]+)<\/command-name>/g)) {
      used.add(strip(match[1] ?? ""));
    }
    return;
  }
  if (!Array.isArray(content)) return;
  for (const block of content) {
    if (!isRecord(block)) continue;
    if (block["type"] === "tool_use" && block["name"] === "Skill" && isRecord(block["input"])) {
      const skill = block["input"]["skill"];
      if (typeof skill === "string") used.add(strip(skill));
    }
    if (block["type"] === "text" && typeof block["text"] === "string")
      collectUsed(block["text"], used);
  }
}

export function readSession(text: string): SessionView {
  const listed = new Set<string>();
  const used = new Set<string>();
  const described = new Set<string>();
  for (const line of text.split("\n")) {
    if (!line.includes("skill") && !line.includes("Skill") && !line.includes("command-name")) {
      continue;
    }
    let entry: unknown;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isRecord(entry)) continue;
    const attachment = entry["attachment"];
    if (isRecord(attachment) && attachment["type"] === "skill_listing") {
      for (const name of namesOf(attachment["names"])) listed.add(name);
      const content = attachment["content"];
      if (typeof content === "string") {
        for (const match of content.matchAll(/^- (\S+?)(?: \([^)]*\))?: \S/gm)) {
          described.add(match[1] ?? "");
        }
      }
    }
    const message = entry["message"];
    if (isRecord(message)) collectUsed(message["content"], used);
  }
  return { listed: [...listed], used, described };
}

export function readSessionFile(file: string): SessionView {
  try {
    return readSession(readFileSync(file, "utf8"));
  } catch {
    return { listed: [], used: new Set(), described: new Set() };
  }
}
