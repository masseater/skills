import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem, Path } from "effect";

import { monorepoRoots } from "./monorepo-roots.ts";

const plainDirectory = Effect.fn("plainDirectory")(function* plainDirectory() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "kogane-roots-" });
  yield* fs.writeFileString(path.join(root, "README.md"), "");
  yield* fs.makeDirectory(path.join(root, "notes"));
  return root;
});

layer(nodeServices)("monorepoRoots", (test) => {
  test.effect("finds no root in a directory without pnpm-workspace.yaml", () =>
    Effect.gen(function* none() {
      const root = yield* plainDirectory();

      const roots = yield* monorepoRoots(root);

      expect(roots).toStrictEqual([]);
    }).pipe(Effect.scoped),
  );

  test.effect("finds the child directories that hold pnpm-workspace.yaml", () =>
    Effect.gen(function* children() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const root = yield* plainDirectory();
      const child = path.join(root, "repo");
      yield* fs.makeDirectory(child);
      yield* fs.writeFileString(path.join(child, "pnpm-workspace.yaml"), "packages: []\n");

      const roots = yield* monorepoRoots(root);

      expect(roots).toStrictEqual([child]);
    }).pipe(Effect.scoped),
  );
});
