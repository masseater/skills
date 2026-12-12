import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, layer } from "@effect/vitest";
import type { PlatformError } from "effect";
import { Array as Arr, Duration, Effect, FileSystem, Option, Path, pipe } from "effect";

import { claude } from "./claude-cli.test.support.ts";
import type { Ran } from "./claude-cli.test.support.ts";
import { modsIn } from "./mods.ts";

/** @hime5 skills.distributed-mods-test.passed */
const PASSED = 0;
/** @hime5 skills.distributed-mods-test.cli-minutes */
const CLI_MINUTES = 10;
/** @hime5 skills.distributed-mods-test.cli-timeout */
const CLI_TIMEOUT = Duration.toMillis(Duration.minutes(CLI_MINUTES));
/** @hime5 skills.distributed-mods-test.mod-parts */
const MOD_PARTS = [".claude-plugin", "hooks", "types", "tsconfig.json", "package.json"];

/** @hime5 skills.distributed-mods-test.failed */
interface Failed {
  readonly mod: string;
  readonly output: string;
}

const failedOf = (mod: string, ran: Ran): Option.Option<Failed> =>
  pipe(
    Option.some({ mod, output: ran.output }),
    Option.filter(() => ran.status !== PASSED),
  );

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

const testedMod = Effect.fn("testedMod")(function* testedMod(plugin: string) {
  const path = yield* Path.Path;
  const target = yield* copyOfMod(plugin, path.basename(plugin));
  return yield* claude(["plugin", "test", target], { cwd: target });
}, Effect.scoped);

const validatedMod = Effect.fn("validatedMod")(function* validatedMod(plugin: string) {
  const path = yield* Path.Path;
  return yield* claude(["plugin", "validate", plugin], { cwd: path.dirname(plugin) });
});

const failuresOf = <Failure, Needs>(
  run: (plugin: string) => Effect.Effect<Ran, Failure, Needs>,
): Effect.Effect<
  readonly Failed[],
  Failure | PlatformError.PlatformError,
  Needs | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* runEach() {
    const path = yield* Path.Path;
    const mods = yield* modsIn(path.resolve(import.meta.dirname, ".."));
    const plugins = pipe(
      mods,
      Arr.map(({ plugin }) => plugin),
      Arr.dedupe,
    );

    expect(plugins).not.toStrictEqual([]);

    const failed = yield* Effect.forEach(
      plugins,
      (plugin) => Effect.map(run(plugin), (ran) => failedOf(path.basename(plugin), ran)),
      { concurrency: 1 },
    );
    return Arr.getSomes(failed);
  });

layer(nodeServices)("mods", (it) => {
  describe("each mod", () => {
    it.effect(
      "passes claude plugin validate",
      () =>
        Effect.gen(function* validates() {
          const failed = yield* failuresOf(validatedMod);

          expect(failed).toStrictEqual([]);
        }),
      CLI_TIMEOUT,
    );

    it.effect(
      "passes its own tests in a copy that holds only the mod",
      () =>
        Effect.gen(function* passesTests() {
          const failed = yield* failuresOf(testedMod);

          expect(failed).toStrictEqual([]);
        }),
      CLI_TIMEOUT,
    );
  });
});
