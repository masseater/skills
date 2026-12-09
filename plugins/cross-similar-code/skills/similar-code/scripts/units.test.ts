import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Number as Num, pipe } from "effect";

import { plan, sourceFiles, split, unitName, warmTargets } from "./units.ts";
import type { Unit } from "./units.ts";

const unit = (repo: string, files: readonly string[], dir = ""): Unit => ({
  repo,
  dir,
  shallow: false,
  files,
});

/** @hime5 cross-similar-code.similar-code-units-test.functions-per-file */
const FUNCTIONS_PER_FILE = 10;
/** @hime5 cross-similar-code.similar-code-units-test.few */
const FEW = 5;
/** @hime5 cross-similar-code.similar-code-units-test.many */
const MANY = 20;
/** @hime5 cross-similar-code.similar-code-units-test.flat */
const FLAT = 40;
/** @hime5 cross-similar-code.similar-code-units-test.one-file */
const ONE_FILE = 1;
/** @hime5 cross-similar-code.similar-code-units-test.two-files */
const TWO_FILES = 2;

const filesIn = (count: number, prefix: string): readonly string[] =>
  Arr.makeBy(count, (index) => `${prefix}/f${index}.ts`);

const countByFiles = (part: Unit): Effect.Effect<number> =>
  Effect.succeed(part.files.length * FUNCTIONS_PER_FILE);

const never = (): Effect.Effect<boolean> => Effect.succeed(false);

const overTwoFiles = (units: readonly Unit[]): Effect.Effect<boolean> =>
  Effect.succeed(
    pipe(
      units,
      Arr.map((part) => part.files.length),
      Num.sumAll,
    ) > TWO_FILES,
  );

const namesOf = (roots: readonly (readonly Unit[])[]): readonly (readonly string[])[] =>
  pipe(
    roots,
    Arr.map((root) =>
      pipe(
        root,
        Arr.map((part) => unitName(part)),
      ),
    ),
  );

describe("sourceFiles", () => {
  it("keeps tracked script sources and drops everything else", () => {
    expect(sourceFiles("a.ts\0README.md\0b/c.tsx\0d.json\0")).toStrictEqual(["a.ts", "b/c.tsx"]);
  });
});

describe("split", () => {
  it("divides a unit by its next directory level and keeps loose files as a shallow unit", () => {
    const parts = split(unit("r", ["a.ts", "libs/x/b.ts", "libs/y/c.ts", "apps/z/d.ts"]));

    expect(
      pipe(
        parts,
        Arr.map((part) => [part.dir, part.shallow, part.files]),
      ),
    ).toStrictEqual([
      ["libs", false, ["libs/x/b.ts", "libs/y/c.ts"]],
      ["apps", false, ["apps/z/d.ts"]],
      ["", true, ["a.ts"]],
    ]);
  });

  it("splits a nested unit one level further", () => {
    const parts = split(unit("r", ["libs/x/b.ts", "libs/y/c.ts"], "libs"));

    expect(
      pipe(
        parts,
        Arr.map((part) => part.dir),
      ),
    ).toStrictEqual(["libs/x", "libs/y"]);
  });
});

describe("warmTargets", () => {
  it.effect("keeps a unit whole when its functions fit in one embedding run", () =>
    Effect.gen(function* fits() {
      const small = unit("r", filesIn(FEW, "x"));
      const targets = yield* warmTargets(small, countByFiles);

      expect(targets).toStrictEqual([small]);
    }),
  );

  it.effect("splits a unit until each part fits, and keeps a part that cannot be split", () =>
    Effect.gen(function* splits() {
      const big = unit("r", [...filesIn(MANY, "libs/a"), ...filesIn(MANY, "libs/b"), "top.ts"]);
      const parts = yield* warmTargets(big, countByFiles);

      expect(
        pipe(
          parts,
          Arr.map((part) => unitName(part)),
        ),
      ).toStrictEqual(["r/libs/a", "r/libs/b", "r (top files)"]);

      const flat = unit(
        "r",
        Arr.makeBy(FLAT, (index) => `f${index}.ts`),
      );
      const whole = yield* warmTargets(flat, countByFiles);

      expect(whole).toStrictEqual([flat]);
    }),
  );
});

/** @hime5 cross-similar-code.similar-code-units-test.first */
const first = unit("a", ["x/1.ts", "y/2.ts", "3.ts"]);
/** @hime5 cross-similar-code.similar-code-units-test.second */
const second = unit("b", ["q/1.ts"]);
/** @hime5 cross-similar-code.similar-code-units-test.third */
const third = unit("c", ["r/1.ts"]);

describe("plan without a cap", () => {
  it.effect("compares the inside of a single repository", () =>
    Effect.gen(function* single() {
      const result = yield* plan([first], never);

      expect(result).toStrictEqual({ roots: [[first]], unresolved: [] });
    }),
  );

  it.effect("uses one root when nothing is capped", () =>
    Effect.gen(function* oneRoot() {
      const result = yield* plan([first, second, third], never);

      expect(result).toStrictEqual({
        roots: [[first, second, third]],
        unresolved: [],
      });
    }),
  );
});

describe("plan under a cap", () => {
  it.effect("falls back to repository pairs when the whole set is capped", () =>
    Effect.gen(function* pairs() {
      const result = yield* plan([first, second, third], (units) =>
        Effect.succeed(units.length > TWO_FILES),
      );

      expect(
        pipe(
          result.roots,
          Arr.map((root) =>
            pipe(
              root,
              Arr.map((part) => part.repo),
            ),
          ),
        ),
      ).toStrictEqual([
        ["a", "b"],
        ["a", "c"],
        ["b", "c"],
      ]);
    }),
  );
});

describe("plan that splits", () => {
  it.effect(
    "splits the larger side of a capped pair and compares the parts with each other too",
    () =>
      Effect.gen(function* splitsPair() {
        const result = yield* plan([first, second], overTwoFiles);

        expect(result.unresolved).toStrictEqual([]);

        const sizes = pipe(
          result.roots,
          Arr.flatten,
          Arr.map((part) => part.files.length),
          Arr.dedupe,
        );

        expect(sizes).toStrictEqual([ONE_FILE]);
        expect(namesOf(result.roots)).toContainEqual(["a/x", "a/y"]);
        expect(namesOf(result.roots)).toContainEqual(["a/x", "b"]);
      }),
  );

  it.effect("splits a single capped repository and compares its parts pairwise", () =>
    Effect.gen(function* splitsSingle() {
      const result = yield* plan([first], overTwoFiles);

      expect(namesOf(result.roots)).toStrictEqual([
        ["a/x", "a/y"],
        ["a/x", "a (top files)"],
        ["a/y", "a (top files)"],
      ]);
    }),
  );

  it.effect("reports what cannot be split", () =>
    Effect.gen(function* stuck() {
      const result = yield* plan([unit("a", ["1.ts", "2.ts"]), second], () => Effect.succeed(true));

      expect(result.roots).toStrictEqual([]);
      expect(result.unresolved).toHaveLength(ONE_FILE);
    }),
  );
});
