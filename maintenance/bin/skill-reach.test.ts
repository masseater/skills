import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vite-plus/test";

import {
  contextOf,
  describedUnder,
  divergedNames,
  entryOf,
  evaluate,
  frontmatterOf,
  markersMatch,
  rankOf,
  tokensOf,
} from "./skill-reach.ts";
import type { ReachCase } from "./skill-reach.ts";

const skill = (
  workspace: string,
  repository: string,
  name: string,
  description: string,
  body: string,
): void => {
  const directory = path.join(workspace, repository, ".claude", "skills", name);
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    path.join(directory, "SKILL.md"),
    `---\nname: ${name}\ndescription: ${description}\n---\n${body}\n`,
  );
};

const workspaceOf = (): string => mkdtempSync(path.join(tmpdir(), "skill-reach-"));

describe("frontmatterOf", () => {
  it("joins folded descriptions and drops quotes", () => {
    const fields = frontmatterOf(
      '---\nname: a\ndescription: >\n  one\n  two\nmetadata: "x"\n---\nbody',
    );
    expect(fields["description"]).toBe("one two");
    expect(fields["metadata"]).toBe("x");
  });
});

describe("tokensOf", () => {
  it("splits latin words and takes bigrams of Japanese runs", () => {
    expect(tokensOf("libs をドメインで")).toEqual(["libs", "をド", "ドメ", "メイ", "イン", "ンで"]);
  });
});

describe("rankOf", () => {
  it("puts the closest document first", () => {
    expect(
      rankOf("ドメインでまとめる", ["音楽の制作", "ワークスペースはドメインで分ける"]),
    ).toEqual([2, 1]);
  });
});

describe("markersMatch", () => {
  it("needs every marker on one line", () => {
    expect(markersMatch("a b\nc", ["a", "b"])).toBe(true);
    expect(markersMatch("a\nb", ["a", "b"])).toBe(false);
  });
});

describe("describedUnder", () => {
  it("shows descriptions in listing order until the budget runs out", () => {
    const workspace = workspaceOf();
    skill(workspace, "repo", "first", "x".repeat(100), "");
    skill(workspace, "repo", "second", "y".repeat(100), "");
    const entries = ["first", "second"].map((name) => entryOf(name, workspace, ["repo"]));
    expect([...describedUnder(entries, 150)]).toEqual(["first"]);
    expect([...describedUnder(entries, 1000)]).toEqual(["first", "second"]);
  });
});

describe("evaluate", () => {
  const reachCase: ReachCase = {
    id: "domain",
    date: "2026-12-01",
    instruction: "ワークスペースをドメインで整理して",
    rule: "ドメインで分ける",
    markers: ["ドメインで分ける"],
    source: "test",
  };

  it("reaches a rule through a described skill that matches the instruction", () => {
    const workspace = workspaceOf();
    skill(
      workspace,
      "repo",
      "layout",
      "ワークスペースをドメインで整理するときに読む",
      "- ワークスペースはドメインで分ける。",
    );
    skill(workspace, "repo", "music", "曲を作るとき", "- 4/4 で作る。");
    const entries = ["layout", "music"].map((name) => entryOf(name, workspace, ["repo"]));
    const verdict = evaluate(reachCase, contextOf(entries, 10000));
    expect(verdict.foundIn).toEqual(["layout"]);
    expect(verdict.reachedBy).toEqual(["listing"]);
  });

  it("does not reach a rule whose skill lost its description to the budget", () => {
    const workspace = workspaceOf();
    skill(
      workspace,
      "repo",
      "layout",
      "ワークスペースをドメインで整理するときに読む",
      "- ワークスペースはドメインで分ける。",
    );
    const entries = [entryOf("layout", workspace, ["repo"])];
    const verdict = evaluate(reachCase, contextOf(entries, 1));
    expect(verdict.written).toBe(true);
    expect(verdict.reached).toBe(false);
  });

  it("reaches a rule written in the hub itself", () => {
    const workspace = workspaceOf();
    skill(workspace, "repo", "masseater-style", "入口", "- ワークスペースはドメインで分ける。");
    const entries = [entryOf("masseater-style", workspace, ["repo"])];
    expect(evaluate(reachCase, contextOf(entries, 1)).reachedBy).toContain("inline");
  });

  it("marks a rule that no skill states as not written", () => {
    const workspace = workspaceOf();
    skill(workspace, "repo", "music", "曲を作るとき", "- 4/4 で作る。");
    const entries = [entryOf("music", workspace, ["repo"])];
    expect(evaluate(reachCase, contextOf(entries, 10000)).written).toBe(false);
  });
});

describe("divergedNames", () => {
  it("lists names whose copies differ in text", () => {
    const workspace = workspaceOf();
    skill(workspace, "one", "same", "d", "- a");
    skill(workspace, "two", "same", "d", "- b");
    skill(workspace, "one", "alone", "d", "- a");
    const entries = ["same", "two:same", "alone"].map((name) =>
      entryOf(name, workspace, ["one", "two"]),
    );
    expect(divergedNames(entries)).toEqual(["same"]);
  });
});
