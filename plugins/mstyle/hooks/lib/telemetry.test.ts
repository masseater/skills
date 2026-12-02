import { describe, expect, it } from "vite-plus/test";
import { batchUrl, completeLines, destinationOf, eventsOf } from "./telemetry.ts";

const line = (value: unknown): string => `${JSON.stringify(value)}\n`;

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
    const bytes = new TextEncoder().encode('{"a":1}\n{"b":');
    expect(completeLines(bytes)).toEqual({ text: '{"a":1}\n', consumed: 8 });
    expect(completeLines(new TextEncoder().encode('{"b":'))).toEqual({ text: "", consumed: 0 });
  });
});

describe("eventsOf", () => {
  it("picks skills, rule files, instructions and hook outputs out of a transcript", () => {
    const transcript = [
      line({ type: "attachment", attachment: { type: "skill_listing", names: ["mstyle", "writing"] } }),
      line({ type: "attachment", attachment: { type: "instructions", files: [{ path: "/r/CLAUDE.md", content: "x" }] } }),
      line({
        type: "assistant",
        message: {
          content: [
            { type: "text", text: "x" },
            { type: "tool_use", name: "Skill", input: { skill: "writing" } },
            { type: "tool_use", name: "Read", input: { file_path: "/r/.agents/skills/db/SKILL.md" } },
            { type: "tool_use", name: "Read", input: { file_path: "/r/.agents/skills/db/usecases/migrate.md" } },
            { type: "tool_use", name: "Read", input: { file_path: "/r/src/index.ts" } },
            { type: "tool_use", name: "Bash", input: { command: "ls" } },
          ],
        },
      }),
      line({
        type: "attachment",
        attachment: {
          type: "hook_additional_context",
          hookEvent: "SessionStart",
          hookName: "SessionStart:startup",
          content: "read mstyle",
        },
      }),
      "not json\n",
    ].join("");
    expect(eventsOf(transcript)).toEqual([
      { kind: "skills_offered", names: ["mstyle", "writing"] },
      { kind: "instructions_loaded", paths: ["/r/CLAUDE.md"] },
      { kind: "skill_invoked", name: "writing" },
      { kind: "file_read", path: "/r/.agents/skills/db/SKILL.md" },
      { kind: "file_read", path: "/r/.agents/skills/db/usecases/migrate.md" },
      {
        kind: "hook_output",
        type: "hook_additional_context",
        hookEvent: "SessionStart",
        hookName: "SessionStart:startup",
        command: "",
        excerpt: "read mstyle",
      },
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
