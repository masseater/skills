import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Hit } from "./bm25.ts";
import type { Skill } from "./catalog.ts";

const BODY_CHARS = 1500;
const DIGITS = 5;

export const SEMANTIC = {
  limit: 3,
  strong: 0.72,
  minimum: 0.68,
  margin: 0.03,
  band: 0.02,
} as const;

export function documentOf(skill: Skill): { title: string; text: string } {
  return { title: skill.name, text: `${skill.description}\n${skill.body.slice(0, BODY_CHARS)}` };
}

export function keyOf(skill: Skill): string {
  const { title, text } = documentOf(skill);
  return createHash("sha256").update(`${title}\n${text}`).digest("hex").slice(0, 32);
}

export type Vectors = Map<string, readonly number[]>;

function fileOf(directory: string): string {
  return path.join(directory, "related-skills", "vectors.json");
}

export function readVectors(directory: string): Vectors {
  try {
    const value: unknown = JSON.parse(readFileSync(fileOf(directory), "utf8"));
    if (typeof value !== "object" || value === null) {return new Map();}
    return new Map(
      Object.entries(value).filter((entry): entry is [string, number[]] => Array.isArray(entry[1])),
    );
  } catch {
    return new Map();
  }
}

export function writeVectors(directory: string, vectors: Vectors): void {
  const file = fileOf(directory);
  mkdirSync(path.dirname(file), { recursive: true });
  const rounded = Object.fromEntries(
    [...vectors].map(([key, vector]) => [
      key,
      vector.map((value) => Number(value.toFixed(DIGITS))),
    ]),
  );
  writeFileSync(`${file}.tmp`, JSON.stringify(rounded));
  renameSync(`${file}.tmp`, file);
}

export function missing<T extends Skill>(skills: readonly T[], vectors: Vectors): T[] {
  return skills.filter((skill) => !vectors.has(keyOf(skill)));
}

function dot(left: readonly number[], right: readonly number[]): number {
  let sum = 0;
  for (let index = 0; index < left.length; index += 1)
    {sum += (left[index] ?? 0) * (right[index] ?? 0);}
  return sum;
}

export function pickSemantic<T extends Skill>(
  skills: readonly T[],
  vectors: Vectors,
  query: readonly number[],
  skip: (skill: T) => boolean,
): Hit<T>[] {
  const names = new Set<string>();
  const ranked = skills
    .flatMap((skill) => {
      const vector = vectors.get(keyOf(skill));
      return vector === undefined ? [] : [{ item: skill, score: dot(query, vector) }];
    })
    .sort((left, right) => right.score - left.score)
    .filter((hit) => {
      if (names.has(hit.item.name)) {return false;}
      names.add(hit.item.name);
      return true;
    });
  const top = ranked[0]?.score ?? 0;
  const third = ranked[2]?.score ?? 0;
  const confident =
    top >= SEMANTIC.strong || (top >= SEMANTIC.minimum && top - third >= SEMANTIC.margin);
  if (!confident) {return [];}
  return ranked
    .filter((hit) => hit.score >= top - SEMANTIC.band && !skip(hit.item))
    .slice(0, SEMANTIC.limit);
}
