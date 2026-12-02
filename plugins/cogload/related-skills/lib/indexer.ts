import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const FRESH_MILLIS = 15 * 60 * 1000;

function lockOf(directory: string): string {
  return path.join(directory, "related-skills", "index.lock");
}

export function isIndexing(directory: string, now = Date.now()): boolean {
  try {
    const started = Number(readFileSync(lockOf(directory), "utf8"));
    return Number.isFinite(started) && now - started < FRESH_MILLIS;
  } catch {
    return false;
  }
}

export function takeLock(directory: string, now = Date.now()): boolean {
  if (isIndexing(directory, now)) {return false;}
  mkdirSync(path.dirname(lockOf(directory)), { recursive: true });
  writeFileSync(lockOf(directory), String(now));
  return true;
}

export function releaseLock(directory: string): void {
  rmSync(lockOf(directory), { force: true });
}

export function startIndexing(directory: string, cwd: string): void {
  if (isIndexing(directory)) {return;}
  const script = path.join(import.meta.dirname, "..", "index-skills.ts");
  const child = spawn(process.execPath, [script, cwd], {
    detached: true,
    stdio: "ignore",
    env: { ...process.env, CLAUDE_PLUGIN_DATA: directory },
  });
  child.unref();
}
