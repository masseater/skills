import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { REASON, decide, styleRead } from "./require-style.ts";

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

describe("decide", () => {
  it("lets the Skill tool through so the entry skill can be read", () => {
    expect(decide("Skill", false)).toStrictEqual(Option.none());
  });

  it("blocks every other tool until the entry skill is read", () => {
    expect(decide("Bash", false)).toStrictEqual(Option.some(REASON));
    expect(decide("mcp__hearthbot__post_message", false)).toStrictEqual(Option.some(REASON));
    expect(decide("Bash", true)).toStrictEqual(Option.none());
  });
});
