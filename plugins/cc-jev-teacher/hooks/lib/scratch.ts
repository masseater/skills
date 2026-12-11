import { Array as Arr, Config, Effect, Path, String as Str, pipe } from "effect";

/** @hime5 cc-jev-teacher.hooks-lib-scratch.temporary-prefixes */
const TEMPORARY_PREFIXES: readonly string[] = ["/tmp/", "/private/", "/var/folders/"];
/** @hime5 cc-jev-teacher.hooks-lib-scratch.scratch-directories */
const SCRATCH_DIRECTORIES = ["projects", "jobs"];

/**
 * @hime5 cc-jev-teacher.hooks-lib-scratch.config-dir
 * @internal
 */
export const configDir = Effect.gen(function* configDirOf() {
  const path = yield* Path.Path;
  const home = yield* Config.String("HOME").pipe(Config.withDefault("/"));
  return yield* Config.String("CLAUDE_CONFIG_DIR").pipe(
    Config.withDefault(path.join(home, ".claude")),
  );
});

/** @internal */
export const isScratch = Effect.fn("isScratch")(function* isScratch(file: string) {
  const path = yield* Path.Path;
  const config = yield* configDir;
  return (
    pipe(
      TEMPORARY_PREFIXES,
      Arr.some((prefix) => Str.startsWith(prefix)(file)),
    ) ||
    pipe(
      SCRATCH_DIRECTORIES,
      Arr.some((dir) => Str.startsWith(`${path.join(config, dir)}/`)(file)),
    )
  );
});
