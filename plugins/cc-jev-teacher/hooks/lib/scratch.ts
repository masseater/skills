import { Array as Arr, Config, Effect, Path, String as Str, pipe } from "effect";

const TEMPORARY = /^(?:\/tmp\/|\/private\/|\/var\/folders\/)/u;
const SCRATCH_DIRECTORIES = ["projects", "jobs"];

/** @internal */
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
    TEMPORARY.test(file) ||
    pipe(
      SCRATCH_DIRECTORIES,
      Arr.some((dir) => Str.startsWith(`${path.join(config, dir)}/`)(file)),
    )
  );
});
