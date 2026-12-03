import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Layer, Option, pipe } from "effect";
import { Digest } from "effect/crypto";

import type { Skill } from "./catalog.ts";
import { keyed, missing, pickSemantic, readVectors, writeVectors } from "./vectors.ts";
import type { Keyed, Vectors } from "./vectors.ts";

const skillNamed = (name: string, description: string = name): Skill => ({
  name,
  description,
  keywords: "",
  body: "",
  file: `/s/${name}/SKILL.md`,
  invocable: true,
  owner: Option.none(),
});

const ONE = 1;
const ZERO = 0;
const UNITS: readonly (readonly number[])[] = [
  [ONE, ZERO, ZERO],
  [ZERO, ONE, ZERO],
  [ZERO, ZERO, ONE],
];

const unit = (index: number): readonly number[] =>
  Option.getOrElse(Arr.get(UNITS, index), (): readonly number[] => []);

const vectorsOf = (entries: readonly (readonly [Keyed<Skill>, readonly number[]])[]): Vectors =>
  new Map(
    pipe(
      entries,
      Arr.map(([item, vector]) => [item.key, vector] as const),
    ),
  );

const namesOf = (hits: readonly { readonly item: Skill }[]): readonly string[] =>
  pipe(
    hits,
    Arr.map((hit) => hit.item.name),
  );

const keyOf = (one: Skill): Effect.Effect<Keyed<Skill>, never, Digest.Digest> =>
  keyed([one]).pipe(
    Effect.map((all) => Option.getOrElse(Arr.head(all), () => ({ item: one, key: "" }))),
  );

const FIRST = 0;
const SECOND = 1;
const THIRD = 2;
const STRONG = 0.8;
const FAINT = 0.1;
const EVEN = 0.5;
const NEAR_EVEN = 0.49;
const BELOW_EVEN = 0.48;
const CLOSE = [STRONG, FAINT, FAINT];
const BLURRED = [EVEN, NEAR_EVEN, BELOW_EVEN];
const PRECISE = 0.123456789;
const ROUNDED = 0.12346;
const never = (): boolean => false;

layer(Layer.mergeAll(nodeServices, Digest.layerWebCrypto))("vectors", (test) => {
  test.effect("keys change only when the description changes", () =>
    Effect.gen(function* keys() {
      const first = yield* keyOf(skillNamed("db", "a"));
      const again = yield* keyOf(skillNamed("db", "a"));
      const changed = yield* keyOf(skillNamed("db", "b"));

      expect([first.key === again.key, first.key === changed.key]).toStrictEqual([true, false]);
    }),
  );

  test.effect("round-trips vectors and lists the skills still missing", () =>
    Effect.gen(function* roundTrips() {
      const fs = yield* FileSystem.FileSystem;
      const directory = yield* fs.makeTempDirectoryScoped({ prefix: "related-vectors-" });
      const before = yield* readVectors(directory);
      const db = yield* keyOf(skillNamed("db"));
      const github = yield* keyOf(skillNamed("github"));
      yield* writeVectors(directory, vectorsOf([[db, [PRECISE, ONE]]]));
      const read = yield* readVectors(directory);
      const left = pipe(
        missing([db, github], read),
        Arr.map((item) => item.item.name),
      );

      expect([before.size, read.get(db.key), left]).toStrictEqual([
        ZERO,
        [ROUNDED, ONE],
        ["github"],
      ]);
    }),
  );
});

layer(Digest.layerWebCrypto)("pickSemantic", (test) => {
  test.effect("picks the close skill only when it stands out and is not skipped", () =>
    Effect.gen(function* picks() {
      const db = yield* keyOf(skillNamed("db"));
      const github = yield* keyOf(skillNamed("github"));
      const music = yield* keyOf(skillNamed("music"));
      const skills = [db, github, music];
      const vectors = vectorsOf([
        [db, unit(FIRST)],
        [github, unit(SECOND)],
        [music, unit(THIRD)],
      ]);
      const close = pickSemantic(skills, vectors, { vector: CLOSE, skip: never });
      const blurred = pickSemantic(skills, vectors, { vector: BLURRED, skip: never });
      const skipped = pickSemantic(skills, vectors, {
        vector: CLOSE,
        skip: (item) => item === db.item,
      });

      expect([namesOf(close), blurred, skipped]).toStrictEqual([["db"], [], []]);
    }),
  );
});
