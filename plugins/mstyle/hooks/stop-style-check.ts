import { defineHook, runHook } from "@r_masseater/cc-effect-hooks";
import type { HookOutput } from "@r_masseater/cc-effect-hooks";
import { Effect, Option } from "effect";

import { gitOutput } from "./lib/git.ts";
import { styleCheckBlock } from "./lib/style-check.ts";

const MASSEATER_REMOTE = /[/:]masseater\//u;
const NOTHING = "0";

const hasChangesIn = Effect.fn("hasChangesIn")(function* hasChangesIn(cwd: string) {
  const status = yield* gitOutput(cwd, ["status", "--porcelain"]);
  const unmerged = yield* gitOutput(cwd, ["rev-list", "--count", "origin/HEAD..HEAD"]);
  return Option.isSome(status) || Option.exists(unmerged, (count) => count !== NOTHING);
});

/** @internal */
export const stopStyleCheck = defineHook({
  entry: import.meta.url,
  on: { Stop: {} },
  timeout: 20,
  run: (input) =>
    Effect.gen(function* checking() {
      const remote = yield* gitOutput(input.cwd, ["remote", "get-url", "origin"]);
      const hasChanges = yield* hasChangesIn(input.cwd);
      const output = styleCheckBlock({
        stopHookActive: input.stop_hook_active,
        masseaterRepository: Option.exists(remote, (url) => MASSEATER_REMOTE.test(url)),
        hasChanges,
      });
      return Option.getOrElse(output, (): HookOutput<"Stop"> => ({}));
    }),
});

if (import.meta.main) {
  runHook(stopStyleCheck, "mstyle");
}
