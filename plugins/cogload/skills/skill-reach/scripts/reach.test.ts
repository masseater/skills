import { describe, expect, it } from "@effect/vitest";
import { Option, String as Str } from "effect";

import { frontmatterOf } from "./frontmatter.ts";
import {
  budgetOf,
  chunkLinesOf,
  describedUnder,
  divergedNames,
  markersMatch,
  uniqueChunks,
} from "./reach.ts";
import type { Entry } from "./reach.ts";
import { indexOf, rankOf, scoresOf, tokensOf } from "./retrieval.ts";

/** @hime5 cogload.skill-reach.reach.test.small-budget */
const SMALL_BUDGET = 150;
/** @hime5 cogload.skill-reach.reach.test.large-budget */
const LARGE_BUDGET = 1000;
/** @hime5 cogload.skill-reach.reach.test.long */
const LONG = 100;
/** @hime5 cogload.skill-reach.reach.test.second */
const SECOND = 2;
/** @hime5 cogload.skill-reach.reach.test.first */
const FIRST = 1;
/** @hime5 cogload.skill-reach.reach.test.no-score */
const NO_SCORE = 0;

const entry = (listed: string, description: string): Entry => ({
  listed,
  base: listed,
  directory: Option.some(`/s/${listed}`),
  description,
  invocable: true,
});

describe("frontmatterOf", () => {
  it("joins folded descriptions and drops quotes", () => {
    const { fields } = frontmatterOf(
      '---\nname: a\ndescription: >\n  one\n  two\nmetadata: "x"\n---\nbody',
    );

    expect([fields["description"], fields["metadata"]]).toStrictEqual(["one two", "x"]);
  });
});

describe("tokensOf", () => {
  it("splits latin words and takes bigrams of Japanese runs", () => {
    expect(tokensOf("libs をドメインで")).toStrictEqual([
      "libs",
      "をド",
      "ドメ",
      "メイ",
      "イン",
      "ンで",
    ]);
  });
});

describe("rankOf", () => {
  it("puts the closest document first", () => {
    expect(
      rankOf("ドメインでまとめる", ["音楽の制作", "ワークスペースはドメインで分ける"]),
    ).toStrictEqual([SECOND, FIRST]);
  });
});

describe("scoresOf", () => {
  it("scores the document that shares rare words with the query highest", () => {
    const index = indexOf(["音楽の制作", "ワークスペースはドメインで分ける"]);
    const [music = NO_SCORE, layout = NO_SCORE] = scoresOf(index, "ドメインで整理する");

    expect(layout).toBeGreaterThan(music);
  });
});

describe("chunkLinesOf", () => {
  it("makes one chunk per rule line with its skill and heading, skipping short and repeated lines", () => {
    const body = "---\nname: layout\n---\n## 配置\n- ワークスペースはドメインで分ける。\n- 短い";
    const chunks = uniqueChunks([...chunkLinesOf("layout", body), ...chunkLinesOf("layout", body)]);

    expect(chunks).toStrictEqual([
      { skill: "layout", text: "layout 配置 - ワークスペースはドメインで分ける。" },
    ]);
  });
});

describe("markersMatch", () => {
  it("needs every marker on one line", () => {
    expect([markersMatch("a b\nc", ["a", "b"]), markersMatch("a\nb", ["a", "b"])]).toStrictEqual([
      true,
      false,
    ]);
  });
});

describe("describedUnder", () => {
  it("shows descriptions in listing order until the budget runs out", () => {
    const entries = [entry("first", Str.repeat(LONG)("x")), entry("second", Str.repeat(LONG)("y"))];

    expect([
      [...describedUnder(entries, SMALL_BUDGET)],
      [...describedUnder(entries, LARGE_BUDGET)],
    ]).toStrictEqual([["first"], ["first", "second"]]);
  });
});

describe("divergedNames", () => {
  it("lists names whose copies differ in text", () => {
    expect(
      divergedNames([
        { base: "same", text: "- a" },
        { base: "same", text: "- b" },
        { base: "alone", text: "- a" },
      ]),
    ).toStrictEqual(["same"]);
  });
});

describe("budgetOf", () => {
  it("reads the listing size from the debug log", () => {
    expect(
      budgetOf("x\nSkill listing over budget: 40 skills, 32000 chars > 30000 budget\n"),
    ).toStrictEqual({ listingCount: 40, listingChars: 32_000, budget: 30_000 });
  });
});
