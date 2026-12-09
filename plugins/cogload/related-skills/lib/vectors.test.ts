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

/** @hime5 cogload.related-skills.lib.vectors.test.one */
const ONE = 1;
/** @hime5 cogload.related-skills.lib.vectors.test.zero */
const ZERO = 0;
/** @hime5 cogload.related-skills.lib.vectors.test.units */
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

/** @hime5 cogload.related-skills.lib.vectors.test.first */
const FIRST = 0;
/** @hime5 cogload.related-skills.lib.vectors.test.second */
const SECOND = 1;
/** @hime5 cogload.related-skills.lib.vectors.test.third */
const THIRD = 2;
/** @hime5 cogload.related-skills.lib.vectors.test.strong */
const STRONG = 0.8;
/** @hime5 cogload.related-skills.lib.vectors.test.faint */
const FAINT = 0.1;
/** @hime5 cogload.related-skills.lib.vectors.test.even */
const EVEN = 0.5;
/** @hime5 cogload.related-skills.lib.vectors.test.near-even */
const NEAR_EVEN = 0.49;
/** @hime5 cogload.related-skills.lib.vectors.test.below-even */
const BELOW_EVEN = 0.48;
/** @hime5 cogload.related-skills.lib.vectors.test.close */
const CLOSE = [STRONG, FAINT, FAINT];
/** @hime5 cogload.related-skills.lib.vectors.test.blurred */
const BLURRED = [EVEN, NEAR_EVEN, BELOW_EVEN];
/** @hime5 cogload.related-skills.lib.vectors.test.precise */
const PRECISE = 0.123456789;
/** @hime5 cogload.related-skills.lib.vectors.test.rounded */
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
