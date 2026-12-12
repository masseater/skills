import { n as CacheRootError, r as cacheRootEffect, t as CACHE_DIRECTORY_NAME } from "./cache-B_fAwTnH.mjs";
import { a as readHookInput, i as blockHook, n as runHookWith, o as writeHookOutput, r as HookBlocked, s as Platform, t as runHook } from "./index-CgNig8WC.mjs";
import { Effect, FileSystem, Path, Schema } from "../../../effect/dist/index.js";
export declare const isRecord: <I>(input: I) => input is I & {
  readonly [x: string]: unknown;
};
type Role = "user" | "assistant";
interface ToolUse {
  readonly tool_use_id: string;
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
}
interface ToolResult {
  readonly tool_use_id: string;
  readonly text: string;
  readonly isError: boolean;
}
interface Message {
  readonly role: Role;
  readonly text: string;
  readonly toolUses: readonly ToolUse[];
  readonly toolResults: readonly ToolResult[];
}
interface ToolCall {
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
interface HistoryToolCall {
  readonly id: string;
  readonly tool: string;
  readonly input: string;
  readonly result: string;
}
interface HistoryEntry {
  readonly index: number;
  readonly role: Role;
  readonly text: string;
  readonly tool_calls?: readonly HistoryToolCall[] | readonly string[];
}
interface CompactionState {
  readonly context: string;
  readonly goal: string;
  readonly history: readonly HistoryEntry[];
}
interface FittedState {
  readonly state: CompactionState;
  readonly tokens: number;
  readonly stage: string;
}
interface FitOptions {
  readonly maxStateTokens: number;
  readonly preserveRecentMessages: number;
  readonly goal: string;
}
export declare const collectToolCalls: (messages: readonly Message[], preserveRecentMessages: number) => readonly ToolCall[];
declare const HistoryTooLarge_base: Schema.Class<HistoryTooLarge, Schema.TaggedStruct<"HistoryTooLarge", {
  readonly reason: Schema.String;
}>, import("../../../effect/dist/Cause.js").YieldableError & {
  readonly brand: unique symbol;
}>;
export declare class HistoryTooLarge extends HistoryTooLarge_base {}
export declare const fitState: (messages: readonly Message[], calls: readonly ToolCall[], options: FitOptions) => Effect.Effect<FittedState, HistoryTooLarge>;
interface InstalledPlugin {
  readonly id: string;
  readonly installPath: string;
  readonly version: unknown;
  readonly sha: unknown;
}

export declare const installedPlugins: (home: string) => Effect.Effect<readonly InstalledPlugin[], never, FileSystem.FileSystem | Path.Path>;
type Place = "ci" | "cloud" | "local";
interface Origin {
  readonly place: Place;
  readonly project: string;
  readonly hook: string;
  readonly sessionId: string;
}
interface JevSettings {
  readonly openRouterKey: string;
  readonly openRouterModel: string;
  readonly allowTraining: boolean;
  readonly attribution: Readonly<Record<string, string>>;
}
interface JevBackend {
  readonly apiKey: string;
  readonly baseURL: string;
  readonly model: string;
  readonly extra: Readonly<Record<string, unknown>>;
  readonly headers: Readonly<Record<string, string>>;
  readonly textState: boolean;
}
interface PlaceEnv {
  readonly githubActions: string;
  readonly remote: string;
}
type JevState = Readonly<Record<string, string>>;
export declare const placeOf: (env: PlaceEnv) => Place;
export declare const jevBackend: (settings: JevSettings, origin: Origin) => JevBackend;
export declare const stateFor: (backend: JevBackend, state: JevState) => JevState | string;
export declare const estimateTokens: (text: string) => number;
export { CACHE_DIRECTORY_NAME, CacheRootError, type CompactionState, type FitOptions, type FittedState, type HistoryEntry, type HistoryToolCall, HookBlocked, type InstalledPlugin, type JevBackend, type JevSettings, type JevState, type Message, type Origin, type Place, type PlaceEnv, type Platform, type Role, type ToolCall, type ToolResult, type ToolUse, blockHook, cacheRootEffect, readHookInput, runHook, runHookWith, writeHookOutput };