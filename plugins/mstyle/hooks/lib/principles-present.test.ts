import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Effect } from "effect";

import { blocksWithoutPrinciples, principlesEnabled, settingsFiles } from "./principles-present.ts";

const ENABLED = { enabledPlugins: { "mstyle-principles@masseater": true } };
const DISABLED = { enabledPlugins: { "mstyle-principles@masseater": false } };
const OTHER_MARKET = { enabledPlugins: { "mstyle-principles@other": true } };
const OTHER_PLUGIN = { enabledPlugins: { "mstyle@masseater": true } };

describe("principlesEnabled", () => {
  it("finds the plugin enabled in any settings layer", () => {
    expect(principlesEnabled([ENABLED])).toBe(true);
    expect(principlesEnabled([{}, OTHER_MARKET])).toBe(true);
  });

  it("lets a later layer turn the plugin off", () => {
    expect(principlesEnabled([ENABLED, DISABLED])).toBe(false);
  });

  it("is off when no layer names the plugin", () => {
    expect(principlesEnabled([OTHER_PLUGIN, "broken", "{}"])).toBe(false);
  });
});

layer(nodeServices)("settingsFiles", (test) => {
  test.effect("reads the user, project, local and managed settings in order of precedence", () =>
    Effect.gen(function* ordered() {
      const files = yield* settingsFiles({ configDir: "/c", projectDir: "/p" });

      expect(files).toStrictEqual([
        "/c/settings.json",
        "/p/.claude/settings.json",
        "/p/.claude/settings.local.json",
        "/etc/claude-code/managed-settings.json",
      ]);
    }),
  );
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
