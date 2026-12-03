import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { claudeArgs } from "./run-args.ts";

const ISOLATION = [
  "--tools",
  "Bash,Write,Edit,Read",
  "--strict-mcp-config",
  "--disable-slash-commands",
  "--setting-sources",
  "project",
];

const ID = "l1-hands-off/ec-site";

describe("claudeArgs", () => {
  it.each([
    ["haiku", "haiku"],
    ["opus", "opus"],
    ["mythos", "claude-mythos-5-2"],
  ])("passes %s as %s to claude -p", (model, id) => {
    expect(
      claudeArgs({ model, id: ID, effort: Option.none(), permissionMode: Option.none() }),
    ).toStrictEqual(["-p", "--model", id, ...ISOLATION]);
  });

  it("passes --effort and --permission-mode when given", () => {
    expect(
      claudeArgs({
        model: "haiku",
        id: ID,
        effort: Option.some("medium"),
        permissionMode: Option.some("bypassPermissions"),
      }),
    ).toStrictEqual([
      "-p",
      "--model",
      "haiku",
      "--effort",
      "medium",
      "--permission-mode",
      "bypassPermissions",
      ...ISOLATION,
    ]);
  });
});
