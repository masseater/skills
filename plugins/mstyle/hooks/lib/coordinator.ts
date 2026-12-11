import { Array as Arr, Config, Effect, String as Str, pipe } from "effect";

/** @hime5 mstyle.hooks.lib.coordinator.terminal-tools */
const TERMINAL_TOOLS = "CLAUDE_CODE_TERMINAL_MCP_TOOLS";

/** @hime5 mstyle.hooks.lib.coordinator.start-thread */
const START_THREAD = "mcp__hearthbot__start_thread";

/** @hime5 mstyle.hooks.lib.coordinator.operations-skill */
export const OPERATIONS_SKILL = "project-operations";

/** @hime5 mstyle.hooks.lib.coordinator.operations-instruction */
export const OPERATIONS_INSTRUCTION = `mstyle:${OPERATIONS_SKILL} スキルも読んで従うこと。`;

export const startsThreads = (terminalTools: string): boolean =>
  pipe(Str.split(",")(terminalTools), Arr.map(Str.trim), Arr.contains(START_THREAD));

/** @internal */
export const isCoordinator = Effect.fn("isCoordinator")(function* isCoordinator() {
  const tools = yield* Config.String(TERMINAL_TOOLS).pipe(Config.withDefault(""));
  return startsThreads(tools);
});
