import {
  Array as Arr,
  DateTime,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { budgetOf } from "./reach.ts";
import type { Probe } from "./reach.ts";

const DATE_LENGTH = 10;
const noSkills = Effect.succeed<readonly string[]>([]);
const noVersion = Effect.succeed("");

const Names = Schema.Array(Schema.String);
const InitEvent = Schema.Struct({
  type: Schema.Literal("system"),
  subtype: Schema.Literal("init"),
  skills: Names.pipe(Schema.withDecodingDefaultKey(noSkills)),
  claude_code_version: Schema.String.pipe(Schema.withDecodingDefaultKey(noVersion)),
}).pipe(Schema.fromJsonString);
const decodeInit = Schema.decodeUnknownOption(InitEvent);

export interface Sources {
  readonly repositories: readonly string[];
  readonly pluginDirs: readonly string[];
}

const probeArgs = Effect.fn("probeArgs")(function* probeArgs(
  log: string,
  workspace: string,
  sources: Sources,
) {
  const path = yield* Path.Path;
  const base = ["-p", "ok", "--max-turns", "1", "--debug-file", log];
  const output = ["--output-format", "stream-json", "--verbose"];
  const dirs = pipe(
    sources.repositories,
    Arr.flatMap((repository) => ["--add-dir", path.join(workspace, repository)]),
  );
  const plugins = pipe(
    sources.pluginDirs,
    Arr.flatMap((pluginDir) => ["--plugin-dir", path.resolve(pluginDir)]),
  );
  return [...base, ...output, ...dirs, ...plugins];
});

const probeRun = Effect.fn("probeRun")(function* probeRun(workspace: string, sources: Sources) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const directory = yield* fs.makeTempDirectoryScoped({ prefix: "skill-reach-" });
  const log = path.join(directory, "debug.log");
  const args = yield* probeArgs(log, workspace, sources);
  const output = yield* spawner.string(
    ChildProcess.make("claude", args, { cwd: workspace, stdin: "ignore", stderr: "ignore" }),
  );
  const debug = yield* fs.readFileString(log);
  return { output, debug };
}, Effect.scoped);

/** @internal */
export const probeOf = Effect.fn("probeOf")(function* probeOf(workspace: string, sources: Sources) {
  const { output, debug } = yield* probeRun(workspace, sources);
  const now = yield* DateTime.now;
  const init = pipe(
    Str.split("\n")(output),
    Arr.map((line) => decodeInit(line)),
    Arr.getSomes,
    Arr.head,
  );
  return {
    claudeVersion: Option.match(init, {
      onNone: () => "",
      onSome: (event) => event.claude_code_version,
    }),
    cwd: workspace,
    addDirs: sources.repositories,
    names: Option.match(init, {
      onNone: (): readonly string[] => [],
      onSome: (event) => event.skills,
    }),
    ...budgetOf(debug),
    takenAt: Str.takeLeft(DateTime.formatIso(now), DATE_LENGTH),
  } satisfies Probe;
});
