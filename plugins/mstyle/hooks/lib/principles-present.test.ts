import { describe, expect, it } from "vite-plus/test";

import { blocksWithoutPrinciples, principlesEnabled, settingsFiles } from "./principles-present.ts";

describe("principlesEnabled", () => {
  it("finds the plugin enabled in any settings layer", () => {
    expect(principlesEnabled([{ enabledPlugins: { "mstyle-principles@masseater": true } }])).toBe(
      true,
    );
    expect(principlesEnabled([{}, { enabledPlugins: { "mstyle-principles@other": true } }])).toBe(
      true,
    );
  });

  it("lets a later layer turn the plugin off", () => {
    expect(
      principlesEnabled([
        { enabledPlugins: { "mstyle-principles@masseater": true } },
        { enabledPlugins: { "mstyle-principles@masseater": false } },
      ]),
    ).toBe(false);
  });

  it("is off when no layer names the plugin", () => {
    expect(
      principlesEnabled([{ enabledPlugins: { "mstyle@masseater": true } }, "broken", undefined]),
    ).toBe(false);
  });
});

describe("settingsFiles", () => {
  it("reads the user, project, local and managed settings in order of precedence", () => {
    expect(settingsFiles({ CLAUDE_CONFIG_DIR: "/c", CLAUDE_PROJECT_DIR: "/p" })).toEqual([
      "/c/settings.json",
      "/p/.claude/settings.json",
      "/p/.claude/settings.local.json",
      "/etc/claude-code/managed-settings.json",
    ]);
  });
});

describe("blocksWithoutPrinciples", () => {
  it("stops file changes and commands", () => {
    expect(blocksWithoutPrinciples({ toolName: "Edit", toolInput: { file_path: "/r/a.ts" } })).toBe(
      true,
    );
    expect(blocksWithoutPrinciples({ toolName: "Bash", toolInput: { command: "git push" } })).toBe(
      true,
    );
  });

  it("lets the agent install the plugin and read", () => {
    expect(
      blocksWithoutPrinciples({
        toolName: "Bash",
        toolInput: { command: "claude plugin install mstyle-principles@masseater" },
      }),
    ).toBe(false);
    expect(blocksWithoutPrinciples({ toolName: "Read", toolInput: { file_path: "/r/a.ts" } })).toBe(
      false,
    );
  });
});
