import type { Message } from "./compaction-types.ts";
import type { Ask } from "./jev.ts";
import { answersFor } from "./output.test.support.ts";
import { Effect, Record as Rec, Ref, String as Str } from "./vendor/effect.js";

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

export interface Calling {
  readonly tool: string;
  readonly input: Readonly<Record<string, unknown>>;
  readonly text: string;
}

export const call = (id: string, calling: Calling): Message =>
  message("assistant", "", { toolUses: [{ tool_use_id: id, ...calling }] });

export const result = (id: string, text: string, isError = false): Message =>
  message("user", "", { toolResults: [{ tool_use_id: id, text, isError }] });

export const FILE_A = Str.repeat(FILE_LINES)("export const a = 1;\n");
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

export interface Seen {
  readonly state: object;
  readonly questions: readonly string[];
}

export const fakeJev =
  (answer: (name: string) => number, seen: Ref.Ref<readonly Seen[]>): Ask =>
  (state, questions) =>
    Effect.andThen(
      Ref.update(seen, (before) => [...before, { state, questions: Rec.keys(questions) }]),
      Effect.succeed(answersFor(questions, answer)),
    );

export const FIT = {
  maxStateTokens: 25_000,
  preserveRecentMessages: 0,
  goal: "fix the test",
};
