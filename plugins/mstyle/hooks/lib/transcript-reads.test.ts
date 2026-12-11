import { Array as Arr, Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { readsInTranscript } from "./transcript-reads.ts";

const encodeJson = Schema.encodeSync(Schema.fromJsonString(Schema.Unknown));

const assistant = (name: string, input: object): string =>
  encodeJson({
    type: "assistant",
    message: { content: [{ type: "tool_use", id: name, name, input }] },
  });

const transcriptOf = (lines: readonly string[]): string => `${Arr.join(lines, "\n")}\n`;

describe("readsInTranscript", () => {
  it("finds the entry skill call and a use case read in the transcript", () => {
    const text = transcriptOf([
      assistant("Skill", { skill: "mstyle:mstyle" }),
      assistant("Read", { file_path: "/x/skills/mstyle/usecases/fix-bug.md" }),
    ]);

    expect(readsInTranscript(text)).toStrictEqual({ style: true, usecase: true });
  });

  it("does not count another skill of the plugin as the entry skill", () => {
    const text = transcriptOf([
      assistant("Skill", { skill: "mstyle:project-operations" }),
      assistant("Read", { file_path: "/x/skills/mstyle/SKILL.md" }),
    ]);

    expect(readsInTranscript(text)).toStrictEqual({ style: false, usecase: false });
  });
});
