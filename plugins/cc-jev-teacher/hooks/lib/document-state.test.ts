import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem, Path, Record as Rec } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { documentStateOf } from "./document-state.ts";

/** @hime5 cc-jev-teacher.hooks-lib-document-state-test.files */
const FILES = {
  "docs/guide.md": "Run ../src/app.ts first, then read README.md and util.ts.\n",
  "README.md": "# Project\n",
  "src/app.ts": "export const app = 1;\n",
  "lib/util.ts": "export const util = 1;\n",
  "other/hidden.ts": "export const hidden = 1;\n",
};

const written = Effect.fn("written")(function* written(root: string, file: string, text: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const target = path.join(root, file);
  yield* fs.makeDirectory(path.dirname(target), { recursive: true });
  yield* fs.writeFileString(target, text);
});

const repository = Effect.fn("repository")(function* repository() {
  const fs = yield* FileSystem.FileSystem;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "cc-jev-teacher-" });
  yield* Effect.forEach(Rec.toEntries(FILES), ([file, text]) => written(root, file, text), {
    concurrency: 1,
    discard: true,
  });
  yield* spawner.string(ChildProcess.make("git", ["init", "--quiet"], { cwd: root }));
  return root;
});

layer(nodeServices)("documentStateOf", (it) => {
  it.effect("lists the repository files the document mentions, by path or by name", () =>
    Effect.gen(function* mentions() {
      const root = yield* repository();
      const fs = yield* FileSystem.FileSystem;
      const real = yield* fs.realPath(root);
      const state = yield* documentStateOf(`${real}/docs/guide.md`, false);

      expect([state.file, state.repository_files]).toStrictEqual([
        "docs/guide.md",
        [
          "README.md",
          "lib/util.ts",
          "src/app.ts (../src/app.ts from the document)",
          "src/ (../src/ from the document)",
        ].join("\n"),
      ]);
    }).pipe(Effect.scoped),
  );
});
