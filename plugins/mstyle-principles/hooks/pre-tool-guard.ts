import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Option, Schema, String as Str } from "effect";

import {
  PreToolUseOutput,
  decide,
  touchesPrinciple,
  transcriptOpensSession,
} from "./lib/principle-guard.ts";
import type { ToolCall } from "./lib/principle-guard.ts";

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));
const noFields = Effect.succeed({});

const GuardInput = Schema.Struct({
  tool_name: emptyString,
  tool_input: Schema.Record(Schema.String, Schema.Unknown).pipe(
    Schema.withDecodingDefaultKey(noFields),
  ),
  transcript_path: emptyString,
});

const inPrincipleSession = Effect.fn("inPrincipleSession")(function* inPrincipleSession(
  transcript: string,
) {
  const fs = yield* FileSystem.FileSystem;
  if (Str.isEmpty(transcript) || !(yield* fs.exists(transcript))) {
    return false;
  }
  const text = yield* fs.readFileString(transcript);
  return transcriptOpensSession(text);
});

const decided = Effect.fn("decided")(function* decided(call: ToolCall, transcript: string) {
  if (!touchesPrinciple(call)) {
    return Option.none();
  }
  const opened = yield* inPrincipleSession(transcript);
  return decide(call, opened);
});

runHook("mstyle-principles")(
  Effect.gen(function* preToolGuard() {
    const input = yield* readHookInput(GuardInput);
    const call = { toolName: input.tool_name, toolInput: input.tool_input };
    const output = yield* decided(call, input.transcript_path);
    yield* Option.match(output, {
      onNone: () => Effect.void,
      onSome: writeHookOutput(PreToolUseOutput),
    });
  }),
);
