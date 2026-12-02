import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export function stateDirectory(): string {
  return process.env["CLAUDE_PLUGIN_DATA"] || path.join(tmpdir(), "skill-radar");
}

function fileOf(directory: string, session: string): string {
  return path.join(directory, "sessions", `${session.replace(/[^A-Za-z0-9_-]/g, "_")}.json`);
}

export function readShown(directory: string, session: string): Set<string> {
  try {
    const value: unknown = JSON.parse(readFileSync(fileOf(directory, session), "utf8"));
    return new Set(Array.isArray(value) ? value.filter((name) => typeof name === "string") : []);
  } catch {
    return new Set();
  }
}

export function recordShown(
  directory: string,
  session: string,
  shown: ReadonlySet<string>,
  event: Record<string, unknown>,
): void {
  try {
    mkdirSync(path.join(directory, "sessions"), { recursive: true });
    writeFileSync(fileOf(directory, session), JSON.stringify([...shown]));
    appendFileSync(path.join(directory, "suggestions.jsonl"), `${JSON.stringify(event)}\n`);
  } catch {
    return;
  }
}
