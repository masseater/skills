import { rmSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import { append, dropSent, readSpool, spoolPath } from "./spool.ts";

describe("spool", () => {
  it("drops only what was sent and keeps what arrived while sending", () => {
    const session = `test-${process.pid}-${Date.now()}`;
    append(session, { n: 1 });
    const sent = readSpool(session);
    append(session, { n: 2 });
    dropSent(session, sent);
    expect(readSpool(session)).toBe('{"n":2}\n');
    dropSent(session, readSpool(session));
    expect(readSpool(session)).toBe("");
    rmSync(spoolPath(session));
  });
});
