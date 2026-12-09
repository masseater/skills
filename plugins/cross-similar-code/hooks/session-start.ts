import { defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import { cacheRootEffect } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Path } from "effect";
import { ChildProcess } from "effect/process";

import { CACHE_SEGMENTS } from "./lib/index.ts";

/**
 * @hime5 cross-similar-code.hooks-session-start.session-start
 * @internal
 */
export const sessionStart = defineHook({
  entry: import.meta.url,
  on: { SessionStart: {} },
  timeout: 20,
  run: () =>
    Effect.gen(function* starting() {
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
      return {};
    }).pipe(Effect.scoped),
});

if (import.meta.main) {
  runHook(sessionStart, "cross-similar-code");
}
