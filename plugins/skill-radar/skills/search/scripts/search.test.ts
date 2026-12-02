import { describe, expect, it } from "vite-plus/test";
import type { Skill } from "../../../hooks/lib/catalog.ts";
import { searchLines } from "./search.ts";

const skill = (name: string, description: string, body = ""): Skill => ({
  name,
  description,
  body,
  file: `/skills/${name}/SKILL.md`,
  invocable: true,
});

describe("searchLines", () => {
  it("lists matching skills best first with their files", () => {
    const lines = searchLines(
      [
        skill("db", "データベースのスキーマとマイグレーション"),
        skill("github", "PR をマージする"),
        skill("db", "copy of db マイグレーション"),
      ],
      "マイグレーションを書く",
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^\d+\.\d\tdb\t/);
    expect(lines[0]).toContain("/skills/db/SKILL.md");
  });

  it("returns nothing when no word matches", () => {
    expect(searchLines([skill("github", "PR をマージする")], "曲を作る")).toEqual([]);
  });
});
