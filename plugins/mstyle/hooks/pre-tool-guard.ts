import { defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Effect, Option, pipe } from "effect";

import {
  gatewayGuard,
  hookBypassGuard,
  MISSING,
  blocksWithoutPrinciples,
  principlesPresent,
  denial,
  toolCallOf,
} from "./lib/index.ts";
import type { HookOutput, ToolCall } from "./lib/index.ts";

const principlesGuard = Effect.fn("principlesGuard")(function* principlesGuard(call: ToolCall) {
  if (!blocksWithoutPrinciples(call)) {
    return Option.none<HookOutput>();
  }
  const present = yield* principlesPresent();
  return Option.liftPredicate(denial(MISSING), () => !present);
});

const decided = Effect.fn("decided")(function* decided(call: ToolCall) {
  const pure = pipe(
    [hookBypassGuard, gatewayGuard],
    Arr.findFirst((guard) => guard(call)),
  );
  if (Option.isSome(pure)) {
    return pure;
  }
  return yield* principlesGuard(call);
});

/**
 * @hime5 mstyle.hooks.pre-tool-guard.pre-tool-guard
 * @internal
 */
export const preToolGuard = defineHook({
  entry: import.meta.url,
  on: {
    PreToolUse: {
      matcher: String.raw`^(Bash|Write|Edit|MultiEdit|NotebookEdit)$|^mcp__.*github.*__(create_or_update_file|delete_file|push_files)$`,
    },
  },
  timeout: 10,
  run: (input) =>
    decided(toolCallOf(input)).pipe(Effect.map(Option.getOrElse((): HookOutput => ({})))),
});

if (import.meta.main) {
  runHook(preToolGuard, "mstyle");
}
