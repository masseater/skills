import { Array as Arr } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { readsInTranscript } from "./transcript-reads.ts";

const skillCall = (skill: string): string =>
  `{"type":"assistant","message":{"content":[{"type":"tool_use","id":"s","name":"Skill","input":{"skill":"${skill}"}}]}}`;

const readCall = (file: string): string =>
  `{"type":"assistant","message":{"content":[{"type":"tool_use","id":"r","name":"Read","input":{"file_path":"${file}"}}]}}`;

const transcriptOf = (lines: readonly string[]): string => `${Arr.join(lines, "\n")}\n`;

describe("readsInTranscript", () => {
  it("finds the entry skill call and a use case read in the transcript", () => {
    const text = transcriptOf([
      skillCall("mstyle:mstyle"),
      readCall("/x/skills/mstyle/usecases/fix-bug.md"),
    ]);

    expect(readsInTranscript(text)).toStrictEqual({ style: true, usecase: true });
  });

  it("does not count another skill of the plugin as the entry skill", () => {
    const text = transcriptOf([
      skillCall("mstyle:project-operations"),
      readCall("/x/skills/mstyle/SKILL.md"),
    ]);

    expect(readsInTranscript(text)).toStrictEqual({ style: false, usecase: false });
  });
});
