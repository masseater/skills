import { existsSync } from "node:fs";

import { describe, expect, it } from "vite-plus/test";

import { MISSING } from "./principles-present.ts";
import { ENTRY_SKILL_FILE, entryContext, readEntry, startOutput } from "./session-start.ts";

const SKILL = `---
name: mstyle
description: 入口
---

# mstyle

- [\`tech-stack\`](references/tech-stack.md)
- [外](https://example.com/a.md)
- [節](#原則)
`;

describe("entryContext", () => {
  it("injects the body without frontmatter and makes relative links absolute", () => {
    const { context, sha } = entryContext(SKILL, "/p/skills/mstyle/SKILL.md");
    expect(context).not.toContain("description: 入口");
    expect(context).toContain("# mstyle");
    expect(context).toContain("](/p/skills/mstyle/references/tech-stack.md)");
    expect(context).toContain("](https://example.com/a.md)");
    expect(context).toContain("](#原則)");
    expect(sha).toMatch(/^[0-9a-f]{12}$/u);
  });

  it("reads the real entry skill and every link it points to exists", () => {
    expect(existsSync(ENTRY_SKILL_FILE)).toBe(true);
    const { context } = readEntry();
    expect(context).toContain("## 作業の種類と playbook");
    const links = [...context.matchAll(/\]\((\/[^)]+)\)/gu)].map((match) => match[1] ?? "");
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {expect(existsSync(link), link).toBe(true);}
  });
});

describe("startOutput", () => {
  const entry = { context: "本文", sha: "000000000000" };

  it("adds the entry skill body", () => {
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
