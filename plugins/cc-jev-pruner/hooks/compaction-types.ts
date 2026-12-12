import type { Role, ToolResult } from "./vendor/_r_masseater/masseater-utils/plugin-kit.js";
import { Option } from "./vendor/effect.js";

export type {
  CompactionState,
  FitOptions,
  FittedState,
  HistoryEntry,
  HistoryToolCall,
  Role,
  ToolCall,
  ToolResult,
} from "./vendor/_r_masseater/masseater-utils/plugin-kit.js";

/** @hime5 cc-jev-pruner.hooks-compaction-types.tool-use */
export interface ToolUse {
  readonly tool_use_id: string;
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly text?: string;
  readonly isError?: true;
}

/** @hime5 cc-jev-pruner.hooks-compaction-types.message */
export interface Message {
  readonly role: Role;
  readonly text: string;
  readonly toolUses: readonly ToolUse[];
  readonly toolResults?: readonly ToolResult[];
}

export const resultsOf = (message: Message): readonly ToolResult[] =>
  Option.getOrElse(Option.fromUndefinedOr(message.toolResults), () => []);
