import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Path, pipe } from "effect";

import { evaluate } from "./evaluate.ts";
import type { ReachCase } from "./reach.ts";
import { chunksOf, contextOf, entryOf } from "./sources.ts";

/** @hime5 cogload.skill-reach.sources.test.roomy */
const ROOMY = 10_000;
/** @hime5 cogload.skill-reach.sources.test.tight */
const TIGHT = 1;

/** @hime5 cogload.skill-reach.sources.test.skill */
interface Skill {
  readonly repository: string;
  readonly name: string;
  readonly description: string;
  readonly body: string;
}

const written = Effect.fn("written")(function* written(workspace: string, skill: Skill) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(workspace, skill.repository, ".claude", "skills", skill.name);
  yield* fs.makeDirectory(directory, { recursive: true });
  yield* fs.writeFileString(
    path.join(directory, "SKILL.md"),
    `---\nname: ${skill.name}\ndescription: ${skill.description}\n---\n${skill.body}\n`,
  );
});

const entriesIn = Effect.fn("entriesIn")(function* entriesIn(skills: readonly Skill[]) {
  const fs = yield* FileSystem.FileSystem;
  const workspace = yield* fs.makeTempDirectoryScoped({ prefix: "skill-reach-" });
  yield* Effect.forEach(skills, (skill) => written(workspace, skill), { concurrency: 1 });
  const names = pipe(
    skills,
    Arr.map((skill) => skill.name),
    Arr.dedupe,
  );
  return yield* Effect.forEach(names, (name) => entryOf(name, workspace, ["repo"]), {
    concurrency: 1,
  });
});

const layout: Skill = {
  repository: "repo",
  name: "layout",
  description: "ワークスペースをドメインで整理するときに読む",
  body: "- ワークスペースはドメインで分ける。",
};
const music: Skill = {
  repository: "repo",
  name: "music",
  description: "曲を作るとき",
  body: "- 4/4 で作る。",
};

const reachCase: ReachCase = {
  id: "domain",
  date: "2026-12-01",
  instruction: "ワークスペースをドメインで整理して",
  rule: "ドメインで分ける",
  markers: ["ドメインで分ける"],
  source: "test",
};

layer(nodeServices)("sources", (test) => {
  test.effect("reads each rule line once from the skills found on disk", () =>
    Effect.gen(function* reads() {
      const entries = yield* entriesIn([
        { ...layout, body: "## 配置\n- ワークスペースはドメインで分ける。\n- 短い" },
      ]);
      const chunks = yield* chunksOf([...entries, ...entries]);

      expect(chunks).toStrictEqual([
        { skill: "layout", text: "layout 配置 - ワークスペースはドメインで分ける。" },
      ]);
    }),
  );

  test.effect("reaches a rule through a described skill that matches the instruction", () =>
    Effect.gen(function* reaches() {
      const entries = yield* entriesIn([layout, music]);
      const context = yield* contextOf(entries, ROOMY);
      const verdict = evaluate(reachCase, context);

      expect([verdict.foundIn, verdict.reachedBy]).toStrictEqual([["layout"], ["listing"]]);
    }),
  );

  test.effect("does not reach a rule whose skill lost its description to the budget", () =>
    Effect.gen(function* lost() {
      const entries = yield* entriesIn([layout]);
      const context = yield* contextOf(entries, TIGHT);
      const verdict = evaluate(reachCase, context);

      expect([verdict.written, verdict.reached]).toStrictEqual([true, false]);
    }),
  );
});

layer(nodeServices)("sources in the hub", (test) => {
  test.effect("reaches a rule written in the hub itself", () =>
    Effect.gen(function* hub() {
      const entries = yield* entriesIn([
        { repository: "repo", name: "mstyle", description: "入口", body: layout.body },
      ]);
      const context = yield* contextOf(entries, TIGHT);

      expect(evaluate(reachCase, context).reachedBy).toStrictEqual(["inline"]);
    }),
  );

  test.effect("marks a rule that no skill states as not written", () =>
    Effect.gen(function* unwritten() {
      const entries = yield* entriesIn([music]);
      const context = yield* contextOf(entries, ROOMY);

      expect(evaluate(reachCase, context).written).toBe(false);
    }),
  );
});
