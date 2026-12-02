import { existsSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import { MISSING } from "./principles-present.ts";
import { ENTRY_SKILL_FILE, INSTRUCTION, readEntry, startOutput } from "./session-start.ts";

describe("readEntry", () => {
  it("tells the agent to read the entry skill instead of injecting its body", () => {
    expect(existsSync(ENTRY_SKILL_FILE)).toBe(true);
    const { context, sha } = readEntry();
    expect(context).toBe(INSTRUCTION);
    expect(context).not.toContain("## 作業の種類と playbook");
    expect(sha).toMatch(/^[0-9a-f]{12}$/u);
  });
});

describe("startOutput", () => {
  const entry = { context: "本文", sha: "000000000000" };

  it("adds the instruction", () => {
    expect(startOutput(true, entry)).toEqual({
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: "本文" },
    });
  });

  it("warns the owner and the agent when the principles are missing", () => {
    expect(startOutput(false, entry)).toEqual({
      systemMessage: MISSING,
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MISSING },
    });
  });
});
