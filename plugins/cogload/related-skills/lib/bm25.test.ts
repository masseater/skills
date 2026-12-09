import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { rank } from "./bm25.ts";

/** @hime5 cogload.related-skills.lib.bm25.test.items */
const items = [
  {
    name: "db",
    description: "データベースのマイグレーション",
    keywords: "",
    body: "drizzle と D1",
  },
  { name: "github", description: "PR をマージする", keywords: "squash", body: "gh api でマージ" },
  {
    name: "writing",
    description: "日本語の文章を書く",
    keywords: "",
    body: "マイグレーションという語は使わない",
  },
];

describe("rank", () => {
  it("ranks a description match above a body-only match", () => {
    const names = pipe(
      rank(items, "マイグレーションを書いて"),
      Arr.map((hit) => hit.item.name),
    );

    expect(names).toStrictEqual(["db", "writing"]);
  });

  it("matches the trigger keywords as strongly as the description", () => {
    const names = pipe(
      rank(items, "squash"),
      Arr.map((hit) => hit.item.name),
    );

    expect(names).toStrictEqual(["github"]);
  });

  it("returns nothing for a query without tokens", () => {
    expect(rank(items, "を に")).toStrictEqual([]);
  });
});
