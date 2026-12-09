import { deny } from "@r_masseater/agent-effect-plugins";
import type { HookOutput as Answer } from "@r_masseater/agent-effect-plugins";
import { Option, Schema } from "effect";

const decodeFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

/** @hime5 mstyle.hooks.lib.tool-call.tool-call */
export interface ToolCall {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}

/** @hime5 mstyle.hooks.lib.tool-call.tool-use */
export type ToolUse = Readonly<{ tool_name: string; tool_input: unknown }>;

export const fieldsOf = (value: unknown): Readonly<Record<string, unknown>> =>
  Option.getOrElse(decodeFields(value), (): Readonly<Record<string, unknown>> => ({}));

export const toolCallOf = (input: ToolUse): ToolCall => ({
  toolName: input.tool_name,
  toolInput: fieldsOf(input.tool_input),
});

/** @hime5 mstyle.hooks.lib.tool-call.hook-output */
export type HookOutput = Answer<"PreToolUse">;

export const denial = (reason: string): HookOutput => deny(reason);
