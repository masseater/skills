import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Effect, Option } from "effect";

import {
  PRINCIPLES_PLUGIN,
  blocksWithoutPrinciples,
  principlesSwitch,
  principlesSynced,
  settingsFiles,
} from "./principles-present.ts";

/** @hime5 mstyle.hooks.lib.principles-present.test.enabled */
const ENABLED = { enabledPlugins: { "mstyle-principles@masseater": true } };
/** @hime5 mstyle.hooks.lib.principles-present.test.disabled */
const DISABLED = { enabledPlugins: { "mstyle-principles@masseater": false } };
/** @hime5 mstyle.hooks.lib.principles-present.test.other-market */
const OTHER_MARKET = { enabledPlugins: { "mstyle-principles@other": true } };
/** @hime5 mstyle.hooks.lib.principles-present.test.other-plugin */
const OTHER_PLUGIN = { enabledPlugins: { "mstyle@masseater": true } };

describe("principlesSwitch", () => {
  it("finds the plugin enabled in any settings layer", () => {
    expect(principlesSwitch([ENABLED])).toStrictEqual(Option.some(true));
    expect(principlesSwitch([{}, OTHER_MARKET])).toStrictEqual(Option.some(true));
  });

  it("lets a later layer turn the plugin off", () => {
    expect(principlesSwitch([ENABLED, DISABLED])).toStrictEqual(Option.some(false));
  });

  it("has no switch when no layer names the plugin", () => {
    expect(principlesSwitch([OTHER_PLUGIN, "broken", "{}"])).toStrictEqual(Option.none());
  });
});

describe("principlesSynced", () => {
  it("finds the plugin synced from the account", () => {
    const synced = { plugins: [{ name: "mstyle" }, { name: PRINCIPLES_PLUGIN }] };

    expect(principlesSynced([{}, synced])).toBe(true);
  });

  it("is off when no account syncs the plugin", () => {
    expect(principlesSynced([{ plugins: [{ name: "mstyle" }] }, "broken"])).toBe(false);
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
