import { Option } from "./vendor/effect.js";

export type Role = "user" | "assistant";

export interface ToolUse {
  readonly tool_use_id: string;
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly text?: string;
  readonly isError?: true;
}

export interface ToolResult {
  readonly tool_use_id: string;
  readonly text: string;
  readonly isError: boolean;
}

export interface Message {
  readonly role: Role;
  readonly text: string;
  readonly toolUses: readonly ToolUse[];
  readonly toolResults?: readonly ToolResult[];
}

export interface ToolCall {
  readonly id: string;
  readonly tool_use_id: string;
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly callIndex: number;
  readonly resultIndex: number;
  readonly resultChars: number;
  readonly isError: boolean;
  readonly pinned: boolean;
}

export interface HistoryToolCall {
  readonly id: string;
  readonly tool: string;
  readonly input: string;
  readonly result: string;
}

export interface HistoryEntry {
  readonly index: number;
  readonly role: Role;
  readonly text: string;
  readonly tool_calls?: readonly HistoryToolCall[] | readonly string[];
}

export interface CompactionState {
  readonly context: string;
  readonly goal: string;
  readonly history: readonly HistoryEntry[];
}

export interface FittedState {
  readonly state: CompactionState;
  readonly tokens: number;
  readonly stage: string;
}

export interface FitOptions {
  readonly maxStateTokens: number;
  readonly preserveRecentMessages: number;
  readonly goal: string;
}

export const resultsOf = (message: Message): readonly ToolResult[] =>
  Option.getOrElse(Option.fromUndefinedOr(message.toolResults), () => []);
