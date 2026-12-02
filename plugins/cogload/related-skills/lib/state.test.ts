import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { readShown, recordShown } from "./state.ts";

describe("state", () => {
  it("remembers shown skills per session", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "radar-state-"));
    expect(readShown(directory, "s/1")).toEqual(new Set());
    recordShown(directory, "s/1", new Set(["db"]));
    expect(readShown(directory, "s/1")).toEqual(new Set(["db"]));
    expect(readShown(directory, "other")).toEqual(new Set());
  });
});
