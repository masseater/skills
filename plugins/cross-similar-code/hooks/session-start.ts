import { cacheRootEffect, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Path } from "effect";
import { ChildProcess } from "effect/process";

import { CACHE_SEGMENTS } from "./lib/runtime.ts";

runHook("cross-similar-code")(
  Effect.gen(function* sessionStart() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const root = yield* cacheRootEffect(CACHE_SEGMENTS);
    yield* fs.makeDirectory(root, { recursive: true });
    const installer = yield* ChildProcess.make(
      process.execPath,
      [path.join(import.meta.dirname, "install.ts")],
      {
        detached: true,
        stdin: "ignore",
        stdout: "ignore",
        stderr: "ignore",
      },
    );
    yield* Effect.asVoid(installer.unref);
  }).pipe(Effect.scoped),
);
