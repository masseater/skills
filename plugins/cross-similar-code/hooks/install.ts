import { cacheRootEffect, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import { Cause, Effect, FileSystem, Path } from "effect";

import { CACHE_SEGMENTS, ensureRuntime, withInstallLock } from "./lib/runtime.ts";

const logFailure = Effect.fn("logFailure")(function* logFailure(
  root: string,
  cause: Cause.Cause<unknown>,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.writeFileString(path.join(root, "install.log"), `${Cause.pretty(cause)}\n`, {
    flag: "a",
  });
});

runHook("cross-similar-code")(
  Effect.gen(function* install() {
    const root = yield* cacheRootEffect(CACHE_SEGMENTS);
    yield* withInstallLock(root, ensureRuntime(root)).pipe(
      Effect.tapCause((cause) => logFailure(root, cause)),
    );
  }),
);
