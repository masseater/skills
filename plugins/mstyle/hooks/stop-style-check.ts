import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Schema } from "effect";

import { gitOutput } from "./lib/git.ts";
import { styleCheckBlock } from "./lib/style-check.ts";

const here = Effect.sync(() => process.cwd());
const inactive = Effect.succeed(false);

const StopHookInput = Schema.Struct({
  cwd: Schema.String.pipe(Schema.withDecodingDefaultKey(here)),
  stop_hook_active: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(inactive)),
});

const StopOutput = Schema.Struct({ decision: Schema.Literal("block"), reason: Schema.String });

const MASSEATER_REMOTE = /[/:]masseater\//u;
const NOTHING = "0";

const hasChangesIn = Effect.fn("hasChangesIn")(function* hasChangesIn(cwd: string) {
  const status = yield* gitOutput(cwd, ["status", "--porcelain"]);
  const unmerged = yield* gitOutput(cwd, ["rev-list", "--count", "origin/HEAD..HEAD"]);
  return Option.isSome(status) || Option.exists(unmerged, (count) => count !== NOTHING);
});

runHook("mstyle")(
  Effect.gen(function* stopStyleCheck() {
    const input = yield* readHookInput(StopHookInput);
    const remote = yield* gitOutput(input.cwd, ["remote", "get-url", "origin"]);
    const hasChanges = yield* hasChangesIn(input.cwd);
    const output = styleCheckBlock({
      stopHookActive: input.stop_hook_active,
      masseaterRepository: Option.exists(remote, (url) => MASSEATER_REMOTE.test(url)),
      hasChanges,
    });
    yield* Option.match(output, {
      onNone: () => Effect.void,
      onSome: writeHookOutput(StopOutput),
    });
  }),
);
