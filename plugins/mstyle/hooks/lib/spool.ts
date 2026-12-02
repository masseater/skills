import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DIR = join(tmpdir(), "mstyle-telemetry");

const safe = (session: string): string => session.replaceAll(/[^A-Za-z0-9_-]/gu, "_");

export const spoolPath = (session: string): string => join(DIR, `${safe(session)}.spool.jsonl`);

export const cursorPath = (session: string): string => join(DIR, `${safe(session)}.cursor.json`);

export function append(session: string, line: unknown): void {
  mkdirSync(DIR, { recursive: true });
  appendFileSync(spoolPath(session), `${JSON.stringify(line)}\n`);
}

export function readSpool(session: string): string {
  try {
    return readFileSync(spoolPath(session), "utf8");
  } catch {
    return "";
  }
}

export function dropSent(session: string, sent: string): void {
  const now = readSpool(session);
  writeFileSync(spoolPath(session), now.startsWith(sent) ? now.slice(sent.length) : now);
}

export function writeCursor(session: string, cursor: unknown): void {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(cursorPath(session), JSON.stringify(cursor));
}
