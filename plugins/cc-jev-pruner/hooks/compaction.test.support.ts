import type { Message } from "./compaction-types.ts";
import type { Ask } from "./jev.ts";
import { answersFor } from "./output.test.support.ts";
import { Effect, Record as Rec, Ref, String as Str } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-test-support.file-lines */
const FILE_LINES = 50;

export const message = (
  role: Message["role"],
  text: string,
  extra: Partial<Message> = {},
): Message => ({
  role,
  text,
  toolUses: [],
  ...extra,
});

/** @hime5 cc-jev-pruner.hooks-compaction-test-support.calling */
export interface Calling {
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly text: string;
}

export const call = (id: string, calling: Calling): Message =>
  message("assistant", "", { toolUses: [{ tool_use_id: id, ...calling }] });

export const result = (id: string, text: string, isError = false): Message =>
  message("user", "", { toolResults: [{ tool_use_id: id, text, isError }] });

/** @hime5 cc-jev-pruner.hooks-compaction-test-support.file-a */
export const FILE_A = Str.repeat(FILE_LINES)("export const a = 1;\n");
/** @hime5 cc-jev-pruner.hooks-compaction-test-support.file-b */
export const FILE_B = Str.repeat(FILE_LINES)("export const b = 2;\n");

export const transcript = (): readonly Message[] => [
  message("user", "Never edit anything under src/generated. Fix the failing test."),
  call("tool-1", { tool: "Read", input: { file_path: "src/a.ts" }, text: FILE_A }),
  result("tool-1", FILE_A),
  message("assistant", "a.ts looks fine; checking b.ts"),
  call("tool-2", { tool: "Read", input: { file_path: "src/b.ts" }, text: FILE_B }),
  result("tool-2", FILE_B),
  call("tool-3", { tool: "Bash", input: { command: "npm test" }, text: "FAIL b.test.ts" }),
  result("tool-3", "FAIL b.test.ts: expected 2 to be 3", true),
  message("assistant", "The failure is in b.test.ts; fixing now."),
  message("user", "go ahead"),
];

/** @hime5 cc-jev-pruner.hooks-compaction-test-support.seen */
export interface Seen {
  readonly state: object;
  readonly questions: readonly string[];
}

export const fakeJev =
  (answer: (name: string) => number, seen: Ref.Ref<readonly Seen[]>): Ask =>
  (state, questions) =>
    seen.pipe(
      Ref.update((before) => [...before, { state, questions: Rec.keys(questions) }]),
      Effect.as(answersFor(questions, answer)),
    );

/** @hime5 cc-jev-pruner.hooks-compaction-test-support.fit */
export const FIT = {
  maxStateTokens: 25_000,
  preserveRecentMessages: 0,
  goal: "fix the test",
};
