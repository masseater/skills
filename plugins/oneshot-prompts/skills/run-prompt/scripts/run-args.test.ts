import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { runOptions } from "./run-args.ts";

/** @hime5 oneshot-prompts.run-prompt.run-args.test.isolation */
const ISOLATION = {
  tools: ["Bash", "Write", "Edit", "Read"],
  mcpServers: {},
  strictMcpConfig: true,
  skills: [],
  settingSources: ["project"],
  persistSession: false,
};

/** @hime5 oneshot-prompts.run-prompt.run-args.test.id */
const ID = "l1-hands-off/ec-site";

describe("runOptions", () => {
  it.each([
    ["haiku", "haiku"],
    ["opus", "opus"],
    ["mythos", "claude-mythos-5-2"],
  ])("passes %s as %s to the Agent SDK", (model, id) => {
    expect(
      runOptions({ model, id: ID, effort: Option.none(), permissionMode: Option.none() }),
    ).toStrictEqual({ model: id, ...ISOLATION });
  });

  it("passes the effort and the permission mode when given", () => {
    expect(
      runOptions({
        model: "haiku",
        id: ID,
        effort: Option.some("medium"),
        permissionMode: Option.some("bypassPermissions"),
      }),
    ).toStrictEqual({
      model: "haiku",
      effort: "medium",
      permissionMode: "bypassPermissions",
      allowDangerouslySkipPermissions: true,
      ...ISOLATION,
    });
  });
});
