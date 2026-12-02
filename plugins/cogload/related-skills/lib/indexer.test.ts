import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { isIndexing, releaseLock, takeLock } from "./indexer.ts";

describe("index lock", () => {
  it("lets one indexer run at a time and frees a stale lock", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "related-lock-"));
    expect(takeLock(directory, 1000)).toBe(true);
    expect(isIndexing(directory, 2000)).toBe(true);
    expect(takeLock(directory, 2000)).toBe(false);
    expect(takeLock(directory, 1000 + 16 * 60 * 1000)).toBe(true);
    releaseLock(directory);
    expect(isIndexing(directory, 2000)).toBe(false);
  });
});
