import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Config, Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";

import { PreToolUseOutput, SESSIONS_DIR, decide, touchesPrinciple } from "./lib/principle-guard.ts";
import type { ToolCall } from "./lib/principle-guard.ts";

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));
const noFields = Effect.succeed({});

const GuardInput = Schema.Struct({
  tool_name: emptyString,
  tool_input: Schema.Record(Schema.String, Schema.Unknown).pipe(
    Schema.withDecodingDefaultKey(noFields),
  ),
  session_id: emptyString,
});

const pluginData = Config.String("CLAUDE_PLUGIN_DATA").pipe(Config.withDefault(""));

const inPrincipleSession = Effect.fn("inPrincipleSession")(function* inPrincipleSession(
  session: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const data = yield* pluginData;
  if (Str.isEmpty(session) || Str.isEmpty(data)) {
    return false;
  }
  return yield* fs.exists(path.join(data, SESSIONS_DIR, path.basename(session)));
});

const decided = Effect.fn("decided")(function* decided(call: ToolCall, session: string) {
  if (!touchesPrinciple(call)) {
    return Option.none();
  }
  const opened = yield* inPrincipleSession(session);
  return decide(call, opened);
});

runHook("mstyle-principles")(
  Effect.gen(function* preToolGuard() {
    const input = yield* readHookInput(GuardInput);
    const call = { toolName: input.tool_name, toolInput: input.tool_input };
    const output = yield* decided(call, input.session_id);
    yield* Option.match(output, {
      onNone: () => Effect.void,
      onSome: writeHookOutput(PreToolUseOutput),
    });
  }),
);
