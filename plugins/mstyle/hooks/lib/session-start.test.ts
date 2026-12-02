import { describe, expect, it } from "vite-plus/test";
import { MISSING } from "./principles-present.ts";
import { START_CONTEXT, startOutput } from "./session-start.ts";

describe("startOutput", () => {
  it("adds only the instruction to read the entry skill", () => {
    expect(startOutput(true)).toEqual({
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: START_CONTEXT },
    });
    expect(START_CONTEXT).toBe("作業を開始する前に、スキル `mstyle` を読んでおくこと。");
  });

  it("warns the owner and the agent when the principles are missing", () => {
    expect(startOutput(false)).toEqual({
      systemMessage: MISSING,
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MISSING },
    });
  });
});
