import { describe, expect, it } from "vite-plus/test";

import { rank } from "./bm25.ts";

const items = [
  { name: "db", description: "データベースのマイグレーション", body: "drizzle と D1" },
  { name: "github", description: "PR をマージする", body: "gh api でマージ" },
  {
    name: "writing",
    description: "日本語の文章を書く",
    body: "マイグレーションという語は使わない",
  },
];

describe("rank", () => {
  it("ranks a description match above a body-only match", () => {
    const names = rank(items, "マイグレーションを書いて").map((hit) => hit.item.name);
    expect(names[0]).toBe("db");
    expect(names).toContain("writing");
    expect(names).not.toContain("github");
  });

  it("returns nothing for a query without tokens", () => {
    expect(rank(items, "を に")).toEqual([]);
  });
});
