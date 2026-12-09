import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem, Path } from "effect";

import { repositoryWithMod } from "#/mod-fixture.test.support.ts";

import { writeModTypes } from "./mod-types.ts";
import { TYPES, binaryWith } from "./zstd.test.support.ts";

/** @hime5 skills.mod-types-mod-types-test.written */
const WRITTEN = `// Written by Claude Code 2.1.0.\n${TYPES}`;
/** @hime5 skills.mod-types-mod-types-test.types-file */
const TYPES_FILE = ".claude-plugin/types/claude-code/index.d.ts";

/** @hime5 skills.mod-types-mod-types-test.with-claude-code */
const withClaudeCode = Effect.gen(function* withClaudeCode() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* repositoryWithMod("export const register = () => 1;\n");
  const cli = path.join(root, "node_modules/@anthropic-ai/claude-code");
  yield* fs.makeDirectory(path.join(cli, "bin"), { recursive: true });
  yield* fs.writeFileString(path.join(cli, "package.json"), '{ "version": "2.1.0" }\n');
  const binary = yield* binaryWith([TYPES]);
  yield* fs.writeFile(path.join(cli, "bin/claude.exe"), binary);
  return root;
});

/** @hime5 skills.mod-types-mod-types-test.writes-types */
const writesTypes = Effect.gen(function* writesTypes() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* withClaudeCode;
  yield* writeModTypes(root);
  const written = yield* fs.readFileString(path.join(root, "plugins/mod", TYPES_FILE));
  const plain = yield* fs.exists(path.join(root, "plugins/plain", TYPES_FILE));

  expect(written).toBe(WRITTEN);
  expect(plain).toBe(false);
});

layer(nodeServices)("writeModTypes", (it) => {
  it.effect(
    "writes the claude-code declarations of the installed Claude Code beside each mod",
    () => Effect.scoped(writesTypes),
  );
});
