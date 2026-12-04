import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Schema, String as Str } from "effect";
import type { Stdio } from "effect";

import { loadReads, mergeReads, readsChanged, saveReads } from "./lib/reads.ts";
import type { Reads } from "./lib/reads.ts";
import { readsStyleNow, styleRequirement } from "./lib/require-style.ts";
import { readsUsecaseNow, usecaseRequirement } from "./lib/require-usecase.ts";
import { PreToolUseOutput, denial } from "./lib/tool-call.ts";

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const RequireInput = Schema.Struct({
  tool_name: emptyString,
  session_id: emptyString,
  tool_input: Schema.optionalKey(Schema.Unknown),
});

type Input = typeof RequireInput.Type;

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

const denied = (reason: Option.Option<string>): Effect.Effect<void, never, Stdio.Stdio> =>
  Option.match(reason, {
    onNone: () => Effect.void,
    onSome: (text) => writeHookOutput(PreToolUseOutput)(denial(text)),
  });

runHook("mstyle")(
  Effect.gen(function* requireStyle() {
    const input = yield* readHookInput(RequireInput);
    if (Str.isEmpty(input.session_id)) {
      return;
    }
    const reads = yield* readsAfter(input);
    yield* denied(requirement(input.tool_name, reads));
  }),
);
