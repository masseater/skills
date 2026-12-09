import type { SessionMessage } from "claude-code";

import { compact } from "./compaction.ts";
import { scoring } from "./output.test.support.ts";
import { Array as Arr, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.file-lines */
const FILE_LINES = 50;
/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.high */
export const HIGH = 0.9;
/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.low */
export const LOW = 0.1;

/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.file-a */
export const FILE_A = Str.repeat(FILE_LINES)("export const a = 1;\n");

export const message = (
  role: SessionMessage["role"],
  text: string,
  extra: Partial<SessionMessage> = {},
): SessionMessage => ({
  role,
  text,
  toolUses: [],
  ...extra,
});

/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.calling */
export interface Calling {
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly text: string;
}

export const call = (id: string, calling: Calling): SessionMessage =>
  message("assistant", "", { toolUses: [{ tool_use_id: id, ...calling }], handle: `h-${id}` });

export const result = (id: string, text: string, isError = false): SessionMessage =>
  message("user", "", { toolResults: [{ tool_use_id: id, text, isError }], handle: `r-${id}` });

/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.transcript */
export const TRANSCRIPT: readonly SessionMessage[] = [
  message("user", "Fix the failing test.", { handle: "h-0" }),
  call("tool-1", { tool: "Read", input: { file_path: "src/a.ts" }, text: FILE_A }),
  result("tool-1", FILE_A),
  call("tool-2", { tool: "Bash", input: { command: "npm test" }, text: "FAIL" }),
  result("tool-2", "FAIL b.test.ts: expected 2 to be 3", true),
  message("assistant", "Fixing now.", { handle: "h-5" }),
  message("user", "go ahead", { handle: "h-6" }),
];

export const secondKept = (name: string): number => {
  if (name === "call_t2" || name === "result_t2") {
    return HIGH;
  }
  return LOW;
};

export const handles = (messages: readonly SessionMessage[]): readonly string[] =>
  pipe(
    messages,
    Arr.map((found) => Option.getOrElse(Option.fromUndefinedOr(found.handle), () => "")),
  );

/** @hime5 cc-jev-pruner.hooks-compaction-session-test-support.decided */
export const DECIDED =
  "decisions: t1:Read:drop_call/call=0.10/result=0.10 t2:Bash:keep/call=0.90/result=0.90";

export const scoredBy = (score: (name: string) => number): ReturnType<typeof compact> =>
  compact(TRANSCRIPT, scoring(score), { preserveRecentMessages: ONE });
