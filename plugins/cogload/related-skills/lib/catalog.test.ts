import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Option, Order, Path, pipe } from "effect";

import { frontmatterOf } from "#/skills/skill-reach/scripts/frontmatter.ts";

import { findSkills, matchListing, skillRoots } from "./catalog.ts";

const written = Effect.fn("written")(function* written(file: string, text: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(path.dirname(file), { recursive: true });
  yield* fs.writeFileString(file, text);
});

describe("frontmatterOf", () => {
  it("reads folded and quoted fields", () => {
    const { fields, body } = frontmatterOf(
      '---\nname: db\ndescription: >-\n  one\n  two\nhint: "x"\n---\n# body\n',
    );
    expect(fields).toStrictEqual({ name: "db", description: "one two", hint: "x" });
    expect(body).toBe("# body\n");
  });
});

const installed = (install: string): string =>
  `{"plugins":{"cogload@m":[{"installPath":"${install}","version":"1","gitCommitSha":"a"}]}}`;

const fixture = Effect.gen(function* fixture() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const home = yield* fs.makeTempDirectoryScoped({ prefix: "radar-home-" });
  const cwd = yield* fs.makeTempDirectoryScoped({ prefix: "radar-cwd-" });
  const install = path.join(home, "cache", "cogload");
  yield* written(
    path.join(cwd, "repo/.claude/skills/db/SKILL.md"),
    "---\nname: db\ndescription: D1\n---\n",
  );
  yield* written(
    path.join(home, ".claude/skills/hidden/SKILL.md"),
    "---\nname: hidden\ndisable-model-invocation: true\n---\n",
  );
  yield* written(
    path.join(install, "skills/slides/SKILL.md"),
    "---\nname: slides\ndescription: deck\n---\n",
  );
  yield* written(path.join(home, ".claude/plugins/installed_plugins.json"), installed(install));
  return { home, cwd };
});

layer(nodeServices)("findSkills and matchListing", (test) => {
  test.effect("finds project, user and plugin skills and maps listed names to them", () =>
    Effect.gen(function* finds() {
      const { home, cwd } = yield* fixture;
      const roots = yield* skillRoots(cwd, home);
      const skills = yield* findSkills(roots);
      const names = pipe(
        skills,
        Arr.map((skill) => skill.name),
        Arr.sortBy(Order.String),
      );
      const hidden = Arr.findFirst(skills, (skill) => skill.name === "hidden");
      const listed = matchListing(skills, ["db", "cogload:slides", "missing"]);
      expect(names).toStrictEqual(["db", "hidden", "slides"]);
      expect(
        pipe(
          hidden,
          Option.map((skill) => skill.invocable),
        ),
      ).toStrictEqual(Option.some(false));
      expect(
        pipe(
          listed,
          Arr.map((skill) => skill.listed),
        ),
      ).toStrictEqual(["db", "cogload:slides"]);
    }),
  );
});
