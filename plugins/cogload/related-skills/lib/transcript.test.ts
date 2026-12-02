import { describe, expect, it } from "vite-plus/test";

import { readSession } from "./transcript.ts";

const lines = [
  {
    attachment: {
      type: "skill_listing",
      names: ["db", "cogload:slides"],
      content: "- db\n- cogload:slides (alias): deck を作る",
    },
  },
  {
    message: {
      content: [{ type: "tool_use", name: "Skill", input: { skill: "github" } }],
    },
  },
  { message: { content: "<command-name>/cogload:slides</command-name>" } },
  { message: { content: "skill の話" } },
]
  .map((line) => JSON.stringify(line))
  .join("\n");

describe("readSession", () => {
  it("collects listed and used skills", () => {
    const view = readSession(`${lines}\nnot json skill`);
    expect(view.listed).toEqual(["db", "cogload:slides"]);
    expect([...view.used].sort()).toEqual(["cogload:slides", "github"]);
    expect([...view.described]).toEqual(["cogload:slides"]);
  });
});
