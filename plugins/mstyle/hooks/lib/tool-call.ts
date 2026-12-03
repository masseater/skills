import { Effect, Schema } from "effect";

import { emptyString } from "./hook-input.ts";

const noFields = Effect.succeed({});
const Fields = Schema.Record(Schema.String, Schema.Unknown);

export const ToolCallInput = Schema.Struct({
  tool_name: emptyString,
  tool_input: Fields.pipe(Schema.withDecodingDefaultKey(noFields)),
});

export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

export const toolCallOf = (input: typeof ToolCallInput.Type): ToolCall => ({
  toolName: input.tool_name,
  toolInput: input.tool_input,
});

export const PreToolUseOutput = Schema.Struct({
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.Literal("PreToolUse"),
    permissionDecision: Schema.Literal("deny"),
    permissionDecisionReason: Schema.String,
  }),
});

export type HookOutput = typeof PreToolUseOutput.Type;

export const denial = (reason: string): HookOutput => ({
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: reason,
  },
});
