import {
  cacheRootEffect,
  readHookInput,
  runHook,
  writeHookOutput,
} from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";

import { CACHE_SEGMENTS, decide } from "./lib/principle-guard.ts";

const text = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));
const noFields = Effect.succeed({});
const Fields = Schema.Record(Schema.String, Schema.Unknown);

const ToolCallInput = Schema.Struct({
  session_id: text,
  tool_name: text,
  tool_input: Fields.pipe(Schema.withDecodingDefaultKey(noFields)),
});

const DenialOutput = Schema.Struct({
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.Literal("PreToolUse"),
    permissionDecision: Schema.Literal("deny"),
    permissionDecisionReason: Schema.String,
  }),
});

const inSession = Effect.fn("inSession")(function* inSession(sessionId: string) {
  if (Str.isEmpty(sessionId)) {
    return false;
  }
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* cacheRootEffect(CACHE_SEGMENTS);
  return yield* fs.exists(path.join(root, path.basename(sessionId)));
});

runHook("mstyle-principles")(
  Effect.gen(function* preToolGuard() {
    const input = yield* readHookInput(ToolCallInput);
    const session = yield* inSession(input.session_id).pipe(Effect.orElseSucceed(() => false));
    const output = decide({ toolName: input.tool_name, toolInput: input.tool_input }, session);
    yield* Option.match(output, {
      onNone: () => Effect.void,
      onSome: writeHookOutput(DenialOutput),
    });
  }),
);
