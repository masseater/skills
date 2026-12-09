import { Option, String as Str } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { Prompt } from "#/lib/prompts.ts";

import { previewOf, searchLines } from "./search-lines.ts";

/** @hime5 oneshot-prompts.search.search-lines.test.clear-brief */
const CLEAR_BRIEF = 3;
/** @hime5 oneshot-prompts.search.search-lines.test.shown */
const SHOWN = 60;

const PROMPTS: readonly Prompt[] = [
  { id: "l1-hands-off/ec-site", level: 1, text: "EC サイトを作って\n詳細" },
  { id: "l3-clear-brief/ec-site", level: CLEAR_BRIEF, text: "EC サイト。カートと決済" },
  { id: "l3-clear-brief/blog", level: CLEAR_BRIEF, text: "ブログ" },
];

describe("searchLines", () => {
  it("keeps the prompts that contain every keyword, at any level", () => {
    expect(searchLines(PROMPTS, ["ec"], Option.none())).toStrictEqual([
      "l1-hands-off/ec-site\tL1\tEC サイトを作って",
      "l3-clear-brief/ec-site\tL3\tEC サイト。カートと決済",
    ]);
  });

  it("narrows to one level", () => {
    expect(searchLines(PROMPTS, ["EC"], Option.some(CLEAR_BRIEF))).toStrictEqual([
      "l3-clear-brief/ec-site\tL3\tEC サイト。カートと決済",
    ]);
  });

  it("finds nothing when one keyword is missing", () => {
    expect(searchLines(PROMPTS, ["EC", "存在しない語"], Option.none())).toStrictEqual([]);
  });
});

describe("previewOf", () => {
  it("shows the first line and cuts it at 60 characters", () => {
    expect(previewOf(`${Str.repeat(SHOWN)("あ")}い\n次`)).toBe(`${Str.repeat(SHOWN)("あ")}…`);
  });
});
