import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { decide as gatewayGuard } from "./lib/gateway-guard.ts";
import { decide as hookBypassGuard } from "./lib/hook-bypass-guard.ts";
import { MISSING, blocksWithoutPrinciples, principlesPresent } from "./lib/principles-present.ts";
import { PreToolUseOutput, ToolCallInput, denial, toolCallOf } from "./lib/tool-call.ts";
import type { HookOutput, ToolCall } from "./lib/tool-call.ts";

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

runHook("mstyle")(
  Effect.gen(function* preToolGuard() {
    const input = yield* readHookInput(ToolCallInput);
    const output = yield* decided(toolCallOf(input));
    yield* Option.match(output, {
      onNone: () => Effect.void,
      onSome: writeHookOutput(PreToolUseOutput),
    });
  }),
);
