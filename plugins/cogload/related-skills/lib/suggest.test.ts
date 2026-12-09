import { Array as Arr, Option, String as Str, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { Listed } from "./catalog.ts";
import { contextOf, isQueriedFile, pick, queryOf } from "./suggest.ts";

const prompted = (prompt: string): ReturnType<typeof queryOf> =>
  queryOf({ hook_event_name: "UserPromptSubmit", prompt, tool_input: {} });

const tooled = (input: Readonly<Record<string, unknown>>): ReturnType<typeof queryOf> =>
  queryOf({ hook_event_name: "PostToolUse", prompt: "", tool_input: input });

const listed = (name: string, description: string, body = ""): Listed => ({
  name,
  listed: name,
  description,
  keywords: "",
  body,
  file: `/s/${name}/SKILL.md`,
  invocable: true,
  owner: Option.none(),
});

/** @hime5 cogload.related-skills.lib.suggest.test.description */
const DESCRIPTION = 120;
/** @hime5 cogload.related-skills.lib.suggest.test.long */
const LONG = 200;

/** @hime5 cogload.related-skills.lib.suggest.test.skills */
const skills = [
  listed(
    "db",
    "データベースのスキーマ定義とマイグレーション。D1 と Drizzle を使う",
    "drizzle config",
  ),
  listed("github", "PR の作成とマージ", "gh api"),
  listed("music", "曲を作る", "DAW"),
  listed("errorpage", "404 ページとエラー応答を設計する", "Not Found"),
];

describe("queryOf", () => {
  it("reads the prompt and skips slash commands", () => {
    expect(prompted("D1 を使う")).toStrictEqual(
      Option.some({ trigger: "prompt", text: "D1 を使う" }),
    );
    expect(prompted("/db")).toStrictEqual(Option.none());
  });

  it("drops harness notices and keeps the message text inside tags", () => {
    expect(
      prompted(
        '<system-reminder>PR の通知</system-reminder><wake><message id="1">D1 を使う</message><!-- note --></wake>',
      ),
    ).toStrictEqual(Option.some({ trigger: "prompt", text: "D1 を使う" }));
    expect(prompted("<system-reminder>通知</system-reminder>")).toStrictEqual(Option.none());
  });

  it("reads paths and commands from tool input", () => {
    expect(tooled({ file_path: "/a/drizzle.config.ts", command: "ls" })).toStrictEqual(
      Option.some({ trigger: "tool", text: "/a/drizzle.config.ts" }),
    );
    expect(tooled({})).toStrictEqual(Option.none());
  });
});

describe("pick", () => {
  it("returns the matching skill and skips ones already shown", () => {
    const query = { trigger: "prompt" as const, text: "D1 のマイグレーションを書きたい" };

    expect(
      pipe(
        pick(skills, query, () => false),
        Arr.map((hit) => hit.item.name),
      ),
    ).toStrictEqual(["db"]);
    expect(pick(skills, query, (skill) => skill.name === "db")).toStrictEqual([]);
  });

  it("returns nothing below the minimum score", () => {
    expect(pick(skills, { trigger: "tool", text: "ls" }, () => false)).toStrictEqual([]);
  });
});

describe("isQueriedFile", () => {
  it("matches the copy of the file the tool touched under another plugin root", () => {
    const doc = { file: "/synced/x/mstyle/skills/mstyle/usecases/land-pr.md" };
    const touched = "/cache/masseater/mstyle/abc/skills/mstyle/usecases/land-pr.md";

    expect(isQueriedFile({ trigger: "tool", text: touched }, doc)).toBe(true);
    expect(
      isQueriedFile({ trigger: "tool", text: "/a/skills/mstyle/usecases/fix-bug.md" }, doc),
    ).toBe(false);
    expect(isQueriedFile({ trigger: "prompt", text: touched }, doc)).toBe(false);
  });
});

describe("contextOf", () => {
  it("names every hit and describes only the ones the listing left without a description", () => {
    const text = contextOf(
      [
        { item: listed("db", Str.repeat(LONG)("x")), score: 2 },
        { item: listed("github", "PR"), score: 1 },
      ],
      new Set(["github"]),
    );
    const [first, ...rest] = Str.split("\n")(text);

    expect(first).toMatch(/^cogload（.*）: db, github$/u);
    expect(rest).toStrictEqual([`- db: ${Str.repeat(DESCRIPTION)("x")}…`]);
  });

  it("lists usecases and references apart from skills, with their path and description", () => {
    const doc: Listed = {
      ...listed("mstyle/usecases/fix-bug", "バグを直すとき"),
      listed: "/s/mstyle/usecases/fix-bug.md",
      file: "/s/mstyle/usecases/fix-bug.md",
      owner: Option.some("mstyle"),
    };
    const text = contextOf(
      [
        { item: doc, score: 3 },
        { item: listed("github", "PR"), score: 1 },
      ],
      new Set(["github", "/s/mstyle/usecases/fix-bug.md"]),
    );

    expect(Str.split("\n")(text)).toStrictEqual([
      "cogload（関係しそうなスキル。合えば Skill ツールで読む）: github",
      "cogload（関係しそうな手順と資料。合えば Read で開く）: /s/mstyle/usecases/fix-bug.md",
      "- /s/mstyle/usecases/fix-bug.md: バグを直すとき",
    ]);
  });
});
