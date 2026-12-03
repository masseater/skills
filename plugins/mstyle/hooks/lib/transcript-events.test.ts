import { describe, expect, it } from "vite-plus/test";

import { transcriptEvents } from "./transcript-events.ts";

const TRANSCRIPT = [
  '{"type":"attachment","attachment":{"type":"skill_listing","names":["mstyle","writing"]}}',
  '{"type":"attachment","attachment":{"type":"instructions","files":[{"path":"/r/CLAUDE.md","content":"secret"}]}}',
  String.raw`{"type":"attachment","attachment":{"type":"hook_additional_context","hookEvent":"UserPromptSubmit","command":"command hook 2","content":"[\"cogload（関係しそうなスキル）: writing, db\\n説明\"]"}}`,
  String.raw`{"type":"attachment","attachment":{"type":"hook_additional_context","hookEvent":"PostToolUse","command":"command hook 3","content":["cogload（関係しそうなスキル）: build-ui\n- build-ui: 画面"]}}`,
  '{"type":"assistant","message":{"content":[{"type":"text","text":"secret"}]}}',
  "not json",
  "",
].join("\n");

describe("transcriptEvents", () => {
  it("records offered skills, instruction files, hook firings and suggestions without their text", () => {
    expect(transcriptEvents(TRANSCRIPT, (file) => ({ path: file }))).toStrictEqual([
      { kind: "skills_offered", names: ["mstyle", "writing"] },
      { kind: "instructions", targets: [{ path: "/r/CLAUDE.md" }] },
      {
        kind: "hook",
        hookEvent: "UserPromptSubmit",
        type: "hook_additional_context",
        command: "command hook 2",
      },
      { kind: "suggested", source: "cogload", names: ["writing", "db"] },
      {
        kind: "hook",
        hookEvent: "PostToolUse",
        type: "hook_additional_context",
        command: "command hook 3",
      },
      { kind: "suggested", source: "cogload", names: ["build-ui"] },
    ]);
  });
});
