import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import {
  batchUrl,
  commandPaths,
  completeLines,
  destinationOf,
  repositoryName,
  rootOf,
  targetOf,
  toolEvent,
  transcriptEvents,
} from "./telemetry.ts";

const AT = "2026-12-02T00:00:00.000Z";
const line = (value: unknown): string => `${JSON.stringify(value)}\n`;

const sandbox = (): string => {
  const root = mkdtempSync(join(tmpdir(), "mstyle-telemetry-test-"));
  mkdirSync(join(root, ".git"));
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "a.ts"), "");
  writeFileSync(join(root, "AGENTS.md"), "");
  return root;
};

describe("destinationOf", () => {
  it("prefers the plugin options and leaves the key to the network when it is not set", () => {
    expect(destinationOf({})).toBeUndefined();
    expect(destinationOf({ AGENT_TELEMETRY_API_KEY: "k" })).toBeUndefined();
    expect(destinationOf({ AGENT_TELEMETRY_URL: "https://a.example/" })).toEqual({
      url: "https://a.example",
      key: undefined,
    });
    expect(
      destinationOf({
        AGENT_TELEMETRY_URL: "https://a.example/",
        AGENT_TELEMETRY_API_KEY: "k",
        CLAUDE_PLUGIN_OPTION_TELEMETRY_URL: "https://b.example",
        CLAUDE_PLUGIN_OPTION_TELEMETRY_API_KEY: " ",
      }),
    ).toEqual({ url: "https://b.example", key: "k" });
  });
});

describe("completeLines", () => {
  it("leaves a line that is still being written for the next turn", () => {
    expect(completeLines(new TextEncoder().encode('{"a":1}\n{"b":'))).toEqual({
      text: '{"a":1}\n',
      consumed: 8,
    });
    expect(completeLines(new TextEncoder().encode('{"b":'))).toEqual({ text: "", consumed: 0 });
  });
});

describe("toolEvent", () => {
  it("keeps only the paths a tool touched, never its content", () => {
    const root = sandbox();
    expect(
      toolEvent(
        {
          tool_name: "Edit",
          cwd: root,
          tool_input: { file_path: "src/a.ts", old_string: "x", new_string: "y" },
        },
        AT,
      ),
    ).toEqual({
      at: AT,
      kind: "tool",
      tool: "Edit",
      paths: [join(root, "src", "a.ts")],
      cwd: root,
    });
    expect(
      toolEvent(
        { tool_name: "Grep", cwd: root, tool_input: { pattern: "secret", path: "src" } },
        AT,
      ),
    ).toEqual({
      at: AT,
      kind: "tool",
      tool: "Grep",
      paths: [join(root, "src")],
      cwd: root,
    });
    expect(toolEvent({ tool_name: "Skill", tool_input: { skill: "writing" } }, AT)).toEqual({
      at: AT,
      kind: "skill",
      name: "writing",
    });
  });

  it("takes from a command only the words that are existing files", () => {
    const root = sandbox();
    expect(commandPaths("cat src/a.ts AGENTS.md missing.ts --flag=x | grep -n foo", root)).toEqual([
      join(root, "src", "a.ts"),
      join(root, "AGENTS.md"),
    ]);
  });
});

describe("targetOf", () => {
  it("names a file by its repository, its plugin, or its path under home", () => {
    const root = sandbox();
    const repoOf = (path: string) => {
      const found = rootOf(path);
      return found === undefined ? undefined : { root: found, repo: "o/r" };
    };
    expect(targetOf(join(root, "src", "a.ts"), repoOf, "/home/u")).toEqual({
      repo: "o/r",
      path: "src/a.ts",
    });
    expect(
      targetOf("/home/u/.claude/plugins/cache/m/p/abc123/skills/x/SKILL.md", repoOf, "/home/u"),
    ).toEqual({
      plugin: "p@m",
      path: "skills/x/SKILL.md",
    });
    expect(targetOf("/home/u/notes.md", () => undefined, "/home/u")).toEqual({
      path: "~/notes.md",
    });
  });

  it("reads the owner and name out of a remote", () => {
    expect(repositoryName("https://github.com/masseater/skills.git")).toBe("masseater/skills");
    expect(repositoryName("git@github.com:masseater/skills.git")).toBe("masseater/skills");
    expect(repositoryName("http://local_proxy@127.0.0.1:1/git/masseater/skills")).toBe(
      "masseater/skills",
    );
  });
});

describe("transcriptEvents", () => {
  it("records offered skills, instruction files, hook firings and suggestions without their text", () => {
    const transcript = [
      line({
        type: "attachment",
        attachment: { type: "skill_listing", names: ["mstyle", "writing"] },
      }),
      line({
        type: "attachment",
        attachment: { type: "instructions", files: [{ path: "/r/CLAUDE.md", content: "secret" }] },
      }),
      line({
        type: "attachment",
        attachment: {
          type: "hook_additional_context",
          hookEvent: "UserPromptSubmit",
          command: "command hook 2",
          content: JSON.stringify(["cogload（関係しそうなスキル）: writing, db\n説明"]),
        },
      }),
      line({ type: "assistant", message: { content: [{ type: "text", text: "secret" }] } }),
      "not json\n",
    ].join("");
    expect(transcriptEvents(transcript, (path) => ({ path }))).toEqual([
      { kind: "skills_offered", names: ["mstyle", "writing"] },
      { kind: "instructions", targets: [{ path: "/r/CLAUDE.md" }] },
      {
        kind: "hook",
        hookEvent: "UserPromptSubmit",
        type: "hook_additional_context",
        command: "command hook 2",
      },
      { kind: "suggested", source: "cogload", names: ["writing", "db"] },
    ]);
  });
});

describe("batchUrl", () => {
  it("keeps the session id within the characters the endpoint accepts", () => {
    expect(batchUrl({ url: "https://a.example", key: "k" }, "a/b.c", 3)).toBe(
      "https://a.example/v1/batches/a_b_c/3",
    );
  });
});
