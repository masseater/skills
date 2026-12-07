import { defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { Effect, Option, String as Str } from "effect";

import { loadReads, mergeReads, readsChanged, saveReads } from "./lib/reads.ts";
import type { Reads } from "./lib/reads.ts";
import { readsStyleNow, styleRequirement } from "./lib/require-style.ts";
import { readsUsecaseNow, usecaseRequirement } from "./lib/require-usecase.ts";
import { denial } from "./lib/tool-call.ts";
import type { HookOutput } from "./lib/tool-call.ts";

type Input = HookInput<"PreToolUse">;

const readsAfter = Effect.fn("readsAfter")(function* readsAfter(input: Input) {
  const before = yield* loadReads(input.session_id);
  const after = mergeReads(before, {
    style: readsStyleNow(input.tool_name, input.tool_input),
    usecase: readsUsecaseNow(input.tool_name, input.tool_input),
  });
  yield* Effect.when(
    saveReads(input.session_id, after),
    Effect.succeed(readsChanged(before, after)),
  );
  return after;
});

const requirement = (toolName: string, reads: Reads): Option.Option<string> =>
  Option.orElse(styleRequirement(toolName, reads.style), () =>
    usecaseRequirement(toolName, reads.usecase),
  );

const denied = (reason: Option.Option<string>): HookOutput =>
  Option.match(reason, { onNone: (): HookOutput => ({}), onSome: denial });

/** @internal */
export const requireStyle = defineHook({
  entry: import.meta.url,
  on: { PreToolUse: {} },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* requiring() {
      if (Str.isEmpty(input.session_id)) {
        return {};
      }
      const reads = yield* readsAfter(input);
      return denied(requirement(input.tool_name, reads));
    }),
});

if (import.meta.main) {
  runHook(requireStyle, "mstyle");
}
