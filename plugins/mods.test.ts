import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, layer } from "@effect/vitest";
import type { PlatformError } from "effect";
import { Array as Arr, Effect, FileSystem, Option, Path, Predicate, Schema, pipe } from "effect";

import { claude } from "./claude-cli.test.support.ts";
import type { Ran } from "./claude-cli.test.support.ts";

/** @hime5 skills.mods-test.passed */
const PASSED = 0;
/** @hime5 skills.mods-test.mod-parts */
const MOD_PARTS = [".claude-plugin", "hooks", "types", "tsconfig.json", "package.json"];

/** @hime5 skills.mods-test.hooks-file */
const HooksFile = Schema.fromJsonString(
  Schema.Struct({ modules: Schema.optional(Schema.Unknown) }),
);
const decodeHooks = Schema.decodeUnknownOption(HooksFile);

/** @hime5 skills.mods-test.failed */
interface Failed {
  readonly mod: string;
  readonly output: string;
}

const failedOf = (mod: string, ran: Ran): Option.Option<Failed> =>
  pipe(
    Option.some({ mod, output: ran.output }),
    Option.filter(() => ran.status !== PASSED),
  );

const isMod = Effect.fn("isMod")(function* isMod(plugins: string, name: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const hooks = path.join(plugins, name, "hooks/hooks.json");
  const text = yield* fs.readFileString(hooks).pipe(Effect.option);
  return pipe(
    text,
    Option.flatMap((json) => decodeHooks(json)),
    Option.exists((parsed) => Predicate.isNotUndefined(parsed.modules)),
  );
});

const modsIn = Effect.fn("modsIn")(function* modsIn(plugins: string) {
  const fs = yield* FileSystem.FileSystem;
  const names = yield* fs.readDirectory(plugins);
  const marked = yield* Effect.all(
    pipe(
      names,
      Arr.map((name) => Effect.map(isMod(plugins, name), (found) => ({ name, found }))),
    ),
    { concurrency: "unbounded" },
  );
  return pipe(
    marked,
    Arr.filter(({ found }) => found),
    Arr.map(({ name }) => name),
  );
});

const copyOfMod = Effect.fn("copyOfMod")(function* copyOfMod(source: string, name: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const work = yield* fs.makeTempDirectoryScoped({ prefix: "mod-" });
  const target = path.join(work, name);
  yield* fs.makeDirectory(target, { recursive: true });
  yield* Effect.all(
    pipe(
      MOD_PARTS,
      Arr.map((part) =>
        fs
          .exists(path.join(source, part))
          .pipe(
            Effect.flatMap((present) =>
              Effect.when(
                fs.copy(path.join(source, part), path.join(target, part)),
                Effect.succeed(present),
              ),
            ),
          ),
      ),
    ),
    { concurrency: "unbounded" },
  );
  return target;
});

const testedMod = Effect.fn("testedMod")(function* testedMod(plugins: string, name: string) {
  const target = yield* copyOfMod(`${plugins}/${name}`, name);
  return yield* claude(["plugin", "test", target], { cwd: target });
}, Effect.scoped);

const validatedMod = Effect.fn("validatedMod")(function* validatedMod(
  plugins: string,
  name: string,
) {
  const path = yield* Path.Path;
  return yield* claude(["plugin", "validate", path.join(plugins, name)], { cwd: plugins });
});

const failuresOf = <Failure, Needs>(
  run: (plugins: string, name: string) => Effect.Effect<Ran, Failure, Needs>,
): Effect.Effect<
  readonly Failed[],
  Failure | PlatformError.PlatformError,
  Needs | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* runEach() {
    const plugins = import.meta.dirname;
    const mods = yield* modsIn(plugins);

    expect(mods).not.toStrictEqual([]);

    const failed = yield* Effect.all(
      pipe(
        mods,
        Arr.map((mod) => Effect.map(run(plugins, mod), (ran) => failedOf(mod, ran))),
      ),
      { concurrency: 1 },
    );
    return Arr.getSomes(failed);
  });

layer(nodeServices)("mods", (it) => {
  describe("each mod", () => {
    it.effect("passes claude plugin validate", () =>
      Effect.gen(function* validates() {
        const failed = yield* failuresOf(validatedMod);

        expect(failed).toStrictEqual([]);
      }),
    );

    it.effect("passes its own tests in a copy that holds only the mod", () =>
      Effect.gen(function* passesTests() {
        const failed = yield* failuresOf(testedMod);

        expect(failed).toStrictEqual([]);
      }),
    );
  });
});
