import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { STYLE_REASON, readsStyleNow, styleRequirement } from "./require-style.ts";

describe("readsStyleNow", () => {
  it("sees the Skill call that reads the entry skill, without a transcript", () => {
    expect(readsStyleNow("Skill", { skill: "mstyle" })).toBe(true);
    expect(readsStyleNow("Skill", { skill: "mstyle:mstyle" })).toBe(true);
  });

  it("ignores other skills and other tools", () => {
    expect(readsStyleNow("Skill", { skill: "mstyle:writing" })).toBe(false);
    expect(readsStyleNow("Bash", { skill: "mstyle" })).toBe(false);
    expect(readsStyleNow("Skill", "mstyle")).toBe(false);
  });
});

describe("styleRequirement", () => {
  it("lets the Skill tool through so the entry skill can be read", () => {
    expect(styleRequirement("Skill", false)).toStrictEqual(Option.none());
  });

  it("lets the agent reply to the owner before reading", () => {
    expect(styleRequirement("mcp__hearthbot__post_message", false)).toStrictEqual(Option.none());
  });

  it("blocks every other tool until the entry skill is read", () => {
    expect(styleRequirement("Bash", false)).toStrictEqual(Option.some(STYLE_REASON));
    expect(styleRequirement("Read", false)).toStrictEqual(Option.some(STYLE_REASON));
    expect(styleRequirement("Bash", true)).toStrictEqual(Option.none());
  });
});
