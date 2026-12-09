import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Path, Record, Schema, pipe } from "effect";

import { dependenciesIn } from "./dependencies.ts";
import { workspaceProjects } from "./workspaces.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 kogane.hooks-workspace-dependencies.test.shared */
const SHARED = { description: "Reads shared things." };

/** @hime5 kogane.hooks-workspace-dependencies.test.files */
const FILES: Readonly<Record<string, unknown>> = {
  "package.json": { name: "root", devDependencies: { shared: "1.0.0" } },
  "libs/app/package.json": {
    name: "app",
    dependencies: { shared: "1.0.0", plain: "1.0.0", lib: "workspace:*" },
  },
  "libs/lib/package.json": { name: "lib" },
  "node_modules/shared/package.json": SHARED,
  "libs/app/node_modules/shared/package.json": SHARED,
  "libs/app/node_modules/plain/package.json": {},
};

const writeJson = Effect.fn("writeJson")(function* writeJson(file: string, value: unknown) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* encodeJson(value);
  yield* fs.makeDirectory(path.dirname(file), { recursive: true });
  yield* fs.writeFileString(file, text);
});

const monorepo = Effect.fn("monorepo")(function* monorepo() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "kogane-deps-" });
  yield* fs.writeFileString(path.join(root, "pnpm-workspace.yaml"), "packages:\n  - libs/*\n");
  yield* Effect.forEach(
    Record.toEntries(FILES),
    ([file, value]) => writeJson(path.join(root, file), value),
    { concurrency: 1 },
  );
  return root;
});

layer(nodeServices)("dependenciesIn", (test) => {
  test.effect("lists each installed dependency with a description once", () =>
    Effect.gen(function* lists() {
      const root = yield* monorepo();
      const projects = yield* workspaceProjects(root);
      const found = yield* dependenciesIn(root, projects);

      expect(
        pipe(
          found,
          Arr.map(({ kind, name, description }) => ({ kind, name, description })),
        ),
      ).toStrictEqual([
        { kind: "dependency", name: "shared", description: "Reads shared things." },
      ]);
    }).pipe(Effect.scoped),
  );
});
