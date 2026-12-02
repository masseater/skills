import { describe, expect, it } from "vite-plus/test";

import { plan, readCompletion, split, sourceFiles, uniquePairs, unitName, warmTargets } from './sweep.ts';
import type { Pair, Unit } from './sweep.ts';

const unit = (repo: string, files: string[], dir = "", shallow = false): Unit => ({
  repo,
  dir,
  shallow,
  files,
});
const side = (path: string, line = 1) => ({ path, name: "f", startLine: line, endLine: line + 3 });
const pair = (left: string, right: string, similarity = 0.9): Pair => ({
  similarity,
  left: side(left),
  right: side(right),
});

describe("sourceFiles", () => {
  it("keeps tracked script sources and drops everything else", () => {
    expect(sourceFiles("a.ts\0README.md\0b/c.tsx\0d.json\0")).toEqual(["a.ts", "b/c.tsx"]);
  });
});

describe("split", () => {
  it("divides a unit by its next directory level and keeps loose files as a shallow unit", () => {
    const parts = split(unit("r", ["a.ts", "libs/x/b.ts", "libs/y/c.ts", "apps/z/d.ts"]));
    expect(parts.map((p) => [p.dir, p.shallow, p.files])).toEqual([
      ["libs", false, ["libs/x/b.ts", "libs/y/c.ts"]],
      ["apps", false, ["apps/z/d.ts"]],
      ["", true, ["a.ts"]],
    ]);
  });

  it("splits a nested unit one level further", () => {
    const [first] = split(unit("r", ["libs/x/b.ts", "libs/y/c.ts"], "libs"));
    expect(first?.dir).toBe("libs/x");
  });
});

describe("readCompletion", () => {
  const report = (extracted: number, embedding: string, comparison: string) => ({
    completion: {
      limits: { max_functions: 10_000 },
      phases: [
        { phase: "extraction", status: "partial", processed: extracted },
        { phase: "embedding", status: embedding },
        { phase: "comparison", status: comparison },
      ],
    },
  });

  it("does not treat unsupported function forms in extraction as a failure", () => {
    expect(readCompletion(report(2399, "complete", "complete"))).toEqual({
      capped: false,
      embedded: true,
      compared: true,
      reasons: [],
      extracted: 2399,
      limit: 10_000,
    });
  });

  it("flags a root that reached the function limit, and unfinished phases", () => {
    const done = readCompletion(report(10_000, "partial", "complete"));
    expect(done.capped).toBe(true);
    expect(done.reasons).toEqual(["embedding partial"]);
  });

  it("counts an embedding that only truncated over-long functions as complete", () => {
    const truncated = {
      completion: {
        limits: { max_functions: 10_000 },
        phases: [
          { phase: "embedding", status: "partial", processed: 5636, total: 5636 },
          { phase: "comparison", status: "complete" },
        ],
        skips: [{ phase: "embedding", reason: "token-truncation", count: 3 }],
      },
    };
    expect(readCompletion(truncated)).toMatchObject({ embedded: true, reasons: [] });
    const dropped = structuredClone(truncated);
    dropped.completion.skips = [{ phase: "embedding", reason: "provider-error", count: 3 }];
    expect(readCompletion(dropped)).toMatchObject({
      embedded: false,
      reasons: ["embedding partial"],
    });
  });

  it("reports a missing report as unfinished", () => {
    expect(readCompletion(undefined).embedded).toBe(false);
  });
});

describe("warmTargets", () => {
  const files = (count: number, prefix: string) =>
    Array.from({ length: count }, (_, i) => `${prefix}/f${i}.ts`);
  const countByFiles = (u: Unit) => u.files.length * 10;

  it("keeps a unit whole when its functions fit in one embedding run", () => {
    const small = unit("r", files(5, "x"));
    expect(warmTargets(small, countByFiles)).toEqual([small]);
  });

  it("splits a unit until each part fits, and keeps a part that cannot be split", () => {
    const big = unit("r", [...files(20, "libs/a"), ...files(20, "libs/b"), "top.ts"]);
    const parts = warmTargets(big, countByFiles).map(unitName);
    expect(parts).toEqual(["r/libs/a", "r/libs/b", "r (top files)"]);
    const flat = unit(
      "r",
      files(40, "x").map((f) => f.slice(2)),
    );
    expect(warmTargets(flat, countByFiles)).toEqual([flat]);
  });
});

describe("uniquePairs", () => {
  it("keeps each pair once, whichever side it is seen from, within one repository or across two", () => {
    const pairs = [
      pair("a/x.ts", "b/y.ts"),
      pair("b/y.ts", "a/x.ts"),
      pair("a/x.ts", "a/z.ts"),
      pair("a/z.ts", "a/x.ts"),
    ];
    expect(uniquePairs(pairs)).toHaveLength(2);
  });
});

describe("plan", () => {
  const a = unit("a", ["x/1.ts", "y/2.ts", "3.ts"]);
  const b = unit("b", ["q/1.ts"]);
  const c = unit("c", ["r/1.ts"]);
  const overTwoFiles = (units: Unit[]) => units.reduce((sum, u) => sum + u.files.length, 0) > 2;

  it("compares the inside of a single repository", () => {
    expect(plan([a], () => false)).toEqual({ roots: [[a]], unresolved: [] });
  });

  it("uses one root when nothing is capped", () => {
    expect(plan([a, b, c], () => false)).toEqual({ roots: [[a, b, c]], unresolved: [] });
  });

  it("falls back to repository pairs when the whole set is capped", () => {
    const result = plan([a, b, c], (units) => units.length > 2);
    expect(result.roots.map((root) => root.map((u) => u.repo))).toEqual([
      ["a", "b"],
      ["a", "c"],
      ["b", "c"],
    ]);
  });

  it("splits the larger side of a capped pair and compares the parts with each other too", () => {
    const result = plan([a, b], overTwoFiles);
    expect(result.unresolved).toEqual([]);
    expect(result.roots.every((root) => root.every((u) => u.files.length === 1))).toBe(true);
    const names = result.roots.map((root) => root.map(unitName));
    expect(names).toContainEqual(["a/x", "a/y"]);
    expect(names).toContainEqual(["a/x", "b"]);
  });

  it("splits a single capped repository and compares its parts pairwise", () => {
    const result = plan([a], overTwoFiles);
    expect(result.roots.map((root) => root.map(unitName))).toEqual([
      ["a/x", "a/y"],
      ["a/x", "a (top files)"],
      ["a/y", "a (top files)"],
    ]);
  });

  it("reports what cannot be split", () => {
    const stuck = plan([unit("a", ["1.ts", "2.ts"]), b], () => true);
    expect(stuck.roots).toEqual([]);
    expect(stuck.unresolved).toHaveLength(1);
  });
});
