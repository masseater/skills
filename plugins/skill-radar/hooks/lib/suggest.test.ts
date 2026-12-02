import { describe, expect, it } from "vite-plus/test";
import type { Listed } from "./catalog.ts";
import { contextOf, pick, queryOf } from "./suggest.ts";

const listed = (name: string, description: string, body = ""): Listed => ({
  name,
  listed: name,
  description,
  body,
  file: `/s/${name}/SKILL.md`,
  invocable: true,
});

const skills = [
  listed("db", "データベースのスキーマ定義とマイグレーション。D1 と Drizzle を使う", "drizzle config"),
  listed("github", "PR の作成とマージ", "gh api"),
  listed("music", "曲を作る", "DAW"),
  listed("errorpage", "404 ページとエラー応答を設計する", "Not Found"),
];

describe("queryOf", () => {
  it("reads the prompt and skips slash commands", () => {
    expect(queryOf({ hook_event_name: "UserPromptSubmit", prompt: "D1 を使う" })).toEqual({
      trigger: "prompt",
      text: "D1 を使う",
    });
    expect(queryOf({ hook_event_name: "UserPromptSubmit", prompt: "/db" })).toBeNull();
  });

  it("drops harness notices and keeps the message text inside tags", () => {
    expect(
      queryOf({
        hook_event_name: "UserPromptSubmit",
        prompt:
          "<system-reminder>PR の通知</system-reminder><wake><message id=\"1\">D1 を使う</message><!-- note --></wake>",
      }),
    ).toEqual({ trigger: "prompt", text: "D1 を使う" });
    expect(
      queryOf({ hook_event_name: "UserPromptSubmit", prompt: "<system-reminder>通知</system-reminder>" }),
    ).toBeNull();
  });

  it("reads paths and commands from tool input", () => {
    expect(
      queryOf({
        hook_event_name: "PostToolUse",
        tool_input: { file_path: "/a/drizzle.config.ts", command: "ls" },
      }),
    ).toEqual({ trigger: "tool", text: "/a/drizzle.config.ts ls" });
    expect(queryOf({ hook_event_name: "PostToolUse", tool_input: {} })).toBeNull();
  });

  it("drops quoted text and later lines of a command, which carry prose rather than the task", () => {
    expect(
      queryOf({
        hook_event_name: "PostToolUse",
        tool_input: { command: `git commit -m "スライドを作る" -m 'x' && wrangler d1\ncat <<EOF\n文章\nEOF` },
      }),
    ).toEqual({ trigger: "tool", text: "git commit -m   -m   && wrangler d1" });
  });
});

describe("pick", () => {
  it("returns the matching skill and skips ones already shown", () => {
    const query = { trigger: "prompt" as const, text: "D1 のマイグレーションを書きたい" };
    expect(pick(skills, query, () => false).map((hit) => hit.item.name)).toEqual(["db"]);
    expect(pick(skills, query, (skill) => skill.name === "db")).toEqual([]);
  });

  it("returns nothing below the minimum score", () => {
    expect(pick(skills, { trigger: "tool", text: "ls" }, () => false)).toEqual([]);
  });
});

describe("contextOf", () => {
  it("names every hit and describes only the ones the listing left without a description", () => {
    const text = contextOf(
      [
        { item: listed("db", "x".repeat(200)), score: 2 },
        { item: listed("github", "PR"), score: 1 },
      ],
      new Set(["github"]),
    );
    const lines = text.split("\n");
    expect(lines[0]).toMatch(/^skill-radar（.*）: db, github$/);
    expect(lines.slice(1)).toEqual([`- db: ${"x".repeat(120)}…`]);
  });
});
