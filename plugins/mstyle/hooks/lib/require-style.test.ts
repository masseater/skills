import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { STYLE_REASON, readsStyleNow, styleRequirement, styleRead } from "./require-style.ts";

const skillCall = (skill: string): string =>
  `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"${skill}"}}]}}`;

const plainMention = '{"type":"user","message":{"content":"Skill mstyle"}}';

describe("styleRead", () => {
  it("finds a Skill call for the entry skill, with or without the plugin prefix", () => {
    expect(styleRead(skillCall("mstyle"))).toBe(true);
    expect(styleRead(`{"type":"user"}\n${skillCall("mstyle:mstyle")}\n`)).toBe(true);
  });

  it("ignores other skills, plain mentions and broken lines", () => {
    expect(styleRead(skillCall("mstyle:writing"))).toBe(false);
    expect(styleRead(skillCall("mstyle-principles:principle-measure"))).toBe(false);
    expect(styleRead(plainMention)).toBe(false);
    expect(styleRead('{"name":"Skill"')).toBe(false);
    expect(styleRead("")).toBe(false);
  });
});

describe("readsStyleNow", () => {
  it("sees the Skill call that reads the entry skill, without a transcript", () => {
    expect(readsStyleNow("Skill", { skill: "mstyle" })).toBe(true);
    expect(readsStyleNow("Skill", { skill: "mstyle:mstyle" })).toBe(true);
  });

  it("ignores other skills and other tools", () => {
    expect(readsStyleNow("Skill", { skill: "mstyle:writing" })).toBe(false);
    expect(readsStyleNow("Bash", { skill: "mstyle" })).toBe(false);
    expect(readsStyleNow("Skill", undefined)).toBe(false);
  });
});

describe("styleRequirement", () => {
  it("lets the Skill tool through so the entry skill can be read", () => {
    expect(styleRequirement("Skill", false)).toStrictEqual(Option.none());
  });

  it("blocks every other tool until the entry skill is read", () => {
    expect(styleRequirement("Bash", false)).toStrictEqual(Option.some(STYLE_REASON));
    expect(styleRequirement("mcp__hearthbot__post_message", false)).toStrictEqual(
      Option.some(STYLE_REASON),
    );
    expect(styleRequirement("Bash", true)).toStrictEqual(Option.none());
  });
});
