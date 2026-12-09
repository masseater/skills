import type { Project } from "@pnpm/workspace.projects-reader";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record,
  Schema,
  String as Str,
  pipe,
} from "effect";

import type { Workspace } from "./workspaces.ts";

const READ_CONCURRENCY = 16;
const WORKSPACE_PROTOCOL = "workspace:";
const MODULES = "node_modules";
const MANIFEST = "package.json";

const Manifest = Schema.Struct({ description: Schema.optional(Schema.String) });

const decodeManifest = Schema.decodeUnknownOption(Schema.fromJsonString(Manifest));

interface Wanted {
  readonly name: string;
  readonly from: string;
}

const wantedOf = ({ rootDir, manifest }: Project): readonly Wanted[] =>
  pipe(
    Record.toEntries({ ...manifest.dependencies, ...manifest.devDependencies }),
    Arr.filter(([, version]) => !Str.startsWith(WORKSPACE_PROTOCOL)(version)),
    Arr.map(([name]) => ({ name, from: rootDir })),
  );

const dependencyOf = Effect.fn("dependencyOf")(function* dependencyOf(
  root: string,
  { name, from }: Wanted,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(from, MODULES, name);
  const text = yield* Effect.option(fs.readFileString(path.join(directory, MANIFEST)));
  return pipe(
    text,
    Option.flatMap(decodeManifest),
    Option.flatMap(({ description }) => Option.fromUndefinedOr(description)),
    Option.filter((description) => Str.isNonEmpty(Str.trim(description))),
    Option.map((description): Workspace => ({
      kind: "dependency",
      name,
      directory: path.relative(root, directory),
      description,
    })),
  );
});

/** @internal */
export const dependenciesIn = Effect.fn("dependenciesIn")(function* dependenciesIn(
  root: string,
  projects: readonly Project[],
) {
  const own = new Set(
    pipe(
      projects,
      Arr.flatMap(({ manifest }) => Option.toArray(Option.fromUndefinedOr(manifest.name))),
    ),
  );
  const wanted = pipe(
    projects,
    Arr.flatMap(wantedOf),
    Arr.filter(({ name }) => !own.has(name)),
    Arr.dedupeWith((left, right) => left.name === right.name),
  );
  const found = yield* Effect.forEach(wanted, (each) => dependencyOf(root, each), {
    concurrency: READ_CONCURRENCY,
  });
  return Arr.getSomes(found);
});
