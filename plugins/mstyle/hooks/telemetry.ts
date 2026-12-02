import { execFileSync } from "node:child_process";
import { closeSync, fstatSync, openSync, readFileSync, readSync } from "node:fs";
import { setGlobalProxyFromEnv } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { cursorPath, dropSent, readSpool, writeCursor } from "./lib/spool.ts";
import {
  batchUrl,
  completeLines,
  destinationOf,
  repositoryName,
  rootOf,
  targetOf,
  transcriptEvents,
} from "./lib/telemetry.ts";
import type { Cursor, SpoolEvent, Target, TelemetryEvent } from "./lib/telemetry.ts";

const TIMEOUT_MS = 8000;
const MAX_BYTES = 32 * 1024 * 1024;

interface Repository { root: string; repo: string; head: string }

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

const git = (cwd: string, args: readonly string[]): string => {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
};

const readCursor = (session: string): Cursor => {
  try {
    const stored = record(JSON.parse(readFileSync(cursorPath(session), "utf8")));
    return {
      offset: typeof stored.offset === "number" ? stored.offset : 0,
      sequence: typeof stored.sequence === "number" ? stored.sequence : 0,
    };
  } catch {
    return { offset: 0, sequence: 0 };
  }
};

const readFrom = (path: string, offset: number): Uint8Array => {
  try {
    const fd = openSync(path, "r");
    try {
      const length = Math.min(Math.max(fstatSync(fd).size - offset, 0), MAX_BYTES);
      const buffer = new Uint8Array(length);
      readSync(fd, buffer, 0, length, offset);
      return buffer;
    } finally {
      closeSync(fd);
    }
  } catch {
    return new Uint8Array();
  }
};

const pluginsOf = (home: string): unknown[] => {
  try {
    const installed = record(
      JSON.parse(readFileSync(join(home, ".claude", "plugins", "installed_plugins.json"), "utf8")),
    );
    return Object.entries(record(installed.plugins)).flatMap(([id, entries]) =>
      (Array.isArray(entries) ? entries : []).map((entry) => ({
        id,
        version: record(entry).version,
        sha: record(entry).gitCommitSha,
      })),
    );
  } catch {
    return [];
  }
};

const main = async (): Promise<void> => {
  const destination = destinationOf(process.env);
  if (destination === undefined) {return;}
  const input = record(JSON.parse(readFileSync(0, "utf8")));
  const session = typeof input.session_id === "string" ? input.session_id : "";
  if (session === "") {return;}
  const transcript = typeof input.transcript_path === "string" ? input.transcript_path : "";
  const home = homedir();

  const repositories = new Map<string, Repository>();
  const repoOf = (path: string): Repository | undefined => {
    const root = rootOf(path);
    if (root === undefined) {return undefined;}
    const known = repositories.get(root);
    if (known !== undefined) {return known;}
    const found = {
      root,
      repo: repositoryName(git(root, ["remote", "get-url", "origin"])) || root,
      head: git(root, ["rev-parse", "HEAD"]),
    };
    repositories.set(root, found);
    return found;
  };
  const target = (path: string): Target => targetOf(path, repoOf, home);

  const cursor = readCursor(session);
  const { text, consumed } = completeLines(readFrom(transcript, cursor.offset));
  const spool = readSpool(session);
  const spooled = spool
    .split("\n")
    .filter((line) => line !== "")
    .map((line): TelemetryEvent | undefined => {
      try {
        const event = JSON.parse(line) as SpoolEvent;
        if (event.kind === "skill" || event.kind === "injected") {return event;}
        return { at: event.at, kind: "tool", tool: event.tool, targets: event.paths.map(target) };
      } catch {
        return undefined;
      }
    })
    .filter((event) => event !== undefined);
  const events = [...spooled, ...transcriptEvents(text, target)];
  if (events.length === 0) {return;}

  const body = gzipSync(
    JSON.stringify({
      version: 2,
      session,
      remoteSession: process.env.CLAUDE_CODE_REMOTE_SESSION_ID ?? "",
      hookEvent: typeof input.hook_event_name === "string" ? input.hook_event_name : "",
      cwd: target(typeof input.cwd === "string" ? input.cwd : process.cwd()),
      sentAt: new Date().toISOString(),
      repositories: [...repositories.values()].map(({ repo, head }) => ({ repo, head })),
      plugins: pluginsOf(home),
      events,
    }),
  );
  const response = await fetch(batchUrl(destination, session, cursor.sequence), {
    method: "PUT",
    headers: {
      "content-type": "application/gzip",
      ...(destination.key === undefined ? {} : { authorization: `Bearer ${destination.key}` }),
    },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    process.stderr.write(`mstyle telemetry: ${response.status}\n`);
    return;
  }
  dropSent(session, spool);
  writeCursor(session, { offset: cursor.offset + consumed, sequence: cursor.sequence + 1 });
};

setGlobalProxyFromEnv();

try {
  await main();
} catch (error) {
  process.stderr.write(`mstyle telemetry: ${String(error)}\n`);
}
