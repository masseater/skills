import { defineHook, runHook } from "@r_masseater/cc-effect-hooks";
import type { HookOutput as Answer } from "@r_masseater/cc-effect-hooks";
import { Config, Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";

import { SESSIONS_DIR, decide, touchesPrinciple } from "./lib/principle-guard.ts";
import type { HookOutput, ToolCall } from "./lib/principle-guard.ts";

const decodeFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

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
    return Option.none<HookOutput>();
  }
  const opened = yield* inPrincipleSession(session);
  return decide(call, opened);
});

/** @internal */
export const preToolGuard = defineHook({
  entry: import.meta.url,
  on: {
    PreToolUse: {
      matcher: String.raw`^(Bash|Write|Edit|MultiEdit|NotebookEdit)$|^mcp__.*github.*__(create_or_update_file|delete_file|push_files)$`,
    },
  },
  timeout: 10,
  run: (input) => {
    const call = {
      toolName: input.tool_name,
      toolInput: Option.getOrElse(decodeFields(input.tool_input), () => ({})),
    };
    return decided(call, input.session_id).pipe(
      Effect.map(Option.getOrElse((): Answer<"PreToolUse"> => ({}))),
    );
  },
});

if (import.meta.main) {
  runHook(preToolGuard, "mstyle-principles");
}
