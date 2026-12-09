import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { PlatformError } from "effect";

import { modsIn } from "#/mods.ts";

import { embeddedTypes } from "./embedded-types.ts";

/** @hime5 skills.mod-types-mod-types.claude-code */
const CLAUDE_CODE = "node_modules/@anthropic-ai/claude-code";
/** @hime5 skills.mod-types-mod-types.binary */
const BINARY = "bin/claude.exe";
/** @hime5 skills.mod-types-mod-types.types-file */
const TYPES_FILE = ".claude-plugin/types/claude-code/index.d.ts";
/** @hime5 skills.mod-types-mod-types.concurrency */
const CONCURRENCY = 4;

const stampOf = (version: string): string => `// Written by Claude Code ${version}.`;

/** @hime5 skills.mod-types-mod-types.manifest */
const Manifest = Schema.fromJsonString(Schema.Struct({ version: Schema.String }));
const decodeManifest = Schema.decodeUnknownOption(Manifest);

const installedVersion = Effect.fn("installedVersion")(function* installedVersion(
  directory: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const manifest = yield* fs
    .readFileString(path.join(directory, "package.json"))
    .pipe(Effect.option);
  return pipe(
    manifest,
    Option.flatMap(decodeManifest),
    Option.map(({ version }) => version),
  );
});

const typesOf = Effect.fn("typesOf")(function* typesOf(directory: string, version: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const binary = yield* fs.readFile(path.join(directory, BINARY)).pipe(Effect.option);
  const types = yield* Option.match(binary, {
    onNone: () => Effect.succeed(Option.none<string>()),
    onSome: embeddedTypes,
  });
  return pipe(
    types,
    Option.map((text) => `${stampOf(version)}\n${text}`),
  );
});

const isStamped =
  (stamp: string) =>
  (text: string): boolean =>
    pipe(text, Str.startsWith(`${stamp}\n`));

const writeAll = Effect.fn("writeAll")(function* writeAll(
  plugins: readonly string[],
  directory: string,
  version: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const targets = pipe(
    plugins,
    Arr.map((plugin) => path.join(plugin, TYPES_FILE)),
  );
  const written = yield* Effect.forEach(
    targets,
    (target) => fs.readFileString(target).pipe(Effect.option),
    { concurrency: CONCURRENCY },
  );
  const stamped = isStamped(stampOf(version));
  if (pipe(written, Arr.every(Option.exists(stamped)))) {
    return;
  }
  const types = yield* typesOf(directory, version);
  const writeTo = (text: string): Effect.Effect<void, PlatformError.PlatformError> =>
    Effect.forEach(
      targets,
      (target) =>
        fs
          .makeDirectory(path.dirname(target), { recursive: true })
          .pipe(Effect.andThen(fs.writeFileString(target, text))),
      { concurrency: CONCURRENCY, discard: true },
    );
  yield* Option.match(types, { onNone: () => Effect.void, onSome: writeTo });
});

/** @internal */
export const writeModTypes = Effect.fn("writeModTypes")(function* writeModTypes(root: string) {
  const path = yield* Path.Path;
  const mods = yield* modsIn(root);
  const plugins = pipe(
    mods,
    Arr.map(({ plugin }) => plugin),
    Arr.dedupe,
  );
  const directory = path.join(root, CLAUDE_CODE);
  const version = yield* installedVersion(directory);
  if (Arr.isReadonlyArrayEmpty(plugins) || Option.isNone(version)) {
    return;
  }
  yield* writeAll(plugins, directory, version.value);
});
