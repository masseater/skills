import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { emptyMessageState, parseMessageState, parseTranslationPair } from './schema.ts';
import type { MessageState, TranslationPair } from './schema.ts';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function resolveDataDir(explicit?: string): string {
  if (explicit) {return explicit;}
  if (process.env.CLAUDE_PLUGIN_DATA) {return process.env.CLAUDE_PLUGIN_DATA;}
  return path.join(homedir(), ".cache", "plamo-ja");
}

function safeName(id: string): string {
  return id.replaceAll(/[^A-Za-z0-9_-]/g, "_") || "default";
}

type Area = "sessions" | "messages";

export type RewriteMode = "unknown" | "ok" | "refused";

function digest(texts: string[]): string {
  return createHash("sha256").update(JSON.stringify(texts)).digest("hex");
}

export class Store {
  readonly dataDir: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
  }

  private file(area: Area, id: string, ext: string): string {
    return path.join(this.dataDir, area, `${safeName(id)}${ext}`);
  }

  private writable(area: Area, id: string, ext: string): string {
    mkdirSync(path.join(this.dataDir, area), { recursive: true });
    return this.file(area, id, ext);
  }

  isOn(sessionId: string, defaultOn: boolean): boolean {
    if (existsSync(this.file("sessions", sessionId, ".off"))) {return false;}
    return defaultOn || existsSync(this.file("sessions", sessionId, ".on"));
  }

  setOn(sessionId: string, on: boolean): void {
    const [set, unset] = on ? [".on", ".off"] : [".off", ".on"];
    writeFileSync(this.writable("sessions", sessionId, set), "");
    rmSync(this.file("sessions", sessionId, unset), { force: true });
  }

  clearHistory(sessionId: string): void {
    rmSync(this.file("sessions", sessionId, ".jsonl"), { force: true });
    rmSync(this.file("sessions", sessionId, ".issued"), { force: true });
  }

  appendHistory(sessionId: string, pairs: TranslationPair[]): void {
    if (pairs.length === 0) {return;}
    const lines = pairs.map((pair) => `${JSON.stringify(pair)}\n`).join("");
    appendFileSync(this.writable("sessions", sessionId, ".jsonl"), lines);
  }

  history(sessionId: string, budget: number): TranslationPair[] {
    const p = this.file("sessions", sessionId, ".jsonl");
    const all = readJsonLines(p);
    let total = all.reduce((sum, pair) => sum + size(pair), 0);
    if (total <= budget) {return all;}
    let start = 0;
    for (const pair of all) {
      if (total <= budget / 2) {break;}
      total -= size(pair);
      start++;
    }
    const kept = all.slice(start);
    writeFileSync(p, kept.map((pair) => `${JSON.stringify(pair)}\n`).join(""));
    return kept;
  }

  markIssued(sessionId: string, texts: string[]): void {
    appendFileSync(this.writable("sessions", sessionId, ".issued"), `${digest(texts)}\n`);
  }

  wasIssued(sessionId: string, texts: string[]): boolean {
    const p = this.file("sessions", sessionId, ".issued");
    if (!existsSync(p)) {return false;}
    return readFileSync(p, "utf8").split("\n").includes(digest(texts));
  }

  rewriteMode(sessionId: string): RewriteMode {
    if (existsSync(this.file("sessions", sessionId, ".rewrite-refused"))) {return "refused";}
    if (existsSync(this.file("sessions", sessionId, ".rewrite-ok"))) {return "ok";}
    return "unknown";
  }

  setRewriteMode(sessionId: string, mode: "ok" | "refused"): void {
    writeFileSync(this.writable("sessions", sessionId, `.rewrite-${mode}`), "");
  }

  readMessage(messageId: string): MessageState {
    const p = this.file("messages", messageId, ".json");
    if (!existsSync(p)) {return emptyMessageState();}
    return parseMessageState(JSON.parse(readFileSync(p, "utf8")));
  }

  writeMessage(messageId: string, state: MessageState): void {
    writeFileSync(this.writable("messages", messageId, ".json"), JSON.stringify(state));
  }

  pruneMessages(now: number = Date.now()): void {
    const dir = path.join(this.dataDir, "messages");
    if (!existsSync(dir)) {return;}
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (now - statSync(p).mtimeMs > ONE_DAY_MS) {rmSync(p, { force: true });}
    }
  }
}

function readJsonLines(p: string): TranslationPair[] {
  if (!existsSync(p)) {return [];}
  return readFileSync(p, "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => parseTranslationPair(JSON.parse(line)));
}

function size(pair: TranslationPair): number {
  return pair.en.length + pair.ja.length;
}
