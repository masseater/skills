import { describe, expect, it } from "vite-plus/test";
import { START_CONTEXT, startOutput } from "./session-start.ts";

describe("startOutput", () => {
  it("adds only the instruction to read the entry skill", () => {
    expect(startOutput()).toEqual({
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: START_CONTEXT },
    });
    expect(START_CONTEXT).toBe("作業を開始する前に、スキル `masseater-style` を読んでおくこと。");
  });
});
