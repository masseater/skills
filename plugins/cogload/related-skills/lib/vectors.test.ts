import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

import type { Skill } from "./catalog.ts";
import { keyOf, missing, pickSemantic, readVectors, writeVectors } from './vectors.ts';
import type { Vectors } from './vectors.ts';

const skill = (name: string, description = name): Skill => ({
  name,
  description,
  body: "",
  file: `/s/${name}/SKILL.md`,
  invocable: true,
});

const unit = (index: number): number[] => [0, 1, 2].map((axis) => (axis === index ? 1 : 0));

function vectorsOf(entries: readonly [Skill, readonly number[]][]): Vectors {
  return new Map(entries.map(([item, vector]) => [keyOf(item), vector]));
}

describe("keyOf", () => {
  it("changes when the description changes", () => {
    expect(keyOf(skill("db", "a"))).not.toBe(keyOf(skill("db", "b")));
    expect(keyOf(skill("db", "a"))).toBe(keyOf(skill("db", "a")));
  });
});

describe("readVectors and writeVectors", () => {
  it("round-trips vectors and lists the skills still missing", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "related-vectors-"));
    expect(readVectors(directory).size).toBe(0);
    const db = skill("db");
    writeVectors(directory, vectorsOf([[db, [0.123456789, 1]]]));
    const read = readVectors(directory);
    expect(read.get(keyOf(db))).toEqual([0.12346, 1]);
    expect(missing([db, skill("github")], read).map((item) => item.name)).toEqual(["github"]);
  });
});

describe("pickSemantic", () => {
  const db = skill("db");
  const github = skill("github");
  const music = skill("music");
  const vectors = vectorsOf([
    [db, unit(0)],
    [github, unit(1)],
    [music, unit(2)],
  ]);

  it("returns the close skill when it stands out", () => {
    const hits = pickSemantic([db, github, music], vectors, [0.8, 0.1, 0.1], () => false);
    expect(hits.map((hit) => hit.item.name)).toEqual(["db"]);
  });

  it("returns nothing when no skill is close enough", () => {
    expect(pickSemantic([db, github, music], vectors, [0.5, 0.49, 0.48], () => false)).toEqual([]);
  });

  it("drops skipped skills", () => {
    expect(
      pickSemantic([db, github, music], vectors, [0.8, 0.1, 0.1], (item) => item === db),
    ).toEqual([]);
  });
});
