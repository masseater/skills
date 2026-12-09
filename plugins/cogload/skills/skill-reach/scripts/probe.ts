import { query } from "@anthropic-ai/claude-agent-sdk";
import type { Options, SdkPluginConfig } from "@anthropic-ai/claude-agent-sdk";
import {
  Array as Arr,
  DateTime,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";

import { budgetOf } from "./reach.ts";
import type { Probe } from "./reach.ts";

/** @hime5 cogload.skill-reach.probe.date-length */
const DATE_LENGTH = 10;
/** @hime5 cogload.skill-reach.probe.no-skills */
const noSkills = Effect.succeed<readonly string[]>([]);
/** @hime5 cogload.skill-reach.probe.no-version */
const noVersion = Effect.succeed("");

/** @hime5 cogload.skill-reach.probe.names */
const Names = Schema.Array(Schema.String);
/** @hime5 cogload.skill-reach.probe.init-message */
const InitMessage = Schema.Struct({
  type: Schema.Literal("system"),
  subtype: Schema.Literal("init"),
  skills: Names.pipe(Schema.withDecodingDefaultKey(noSkills)),
  claude_code_version: Schema.String.pipe(Schema.withDecodingDefaultKey(noVersion)),
});
const isInit = Schema.is(InitMessage);

/** @hime5 cogload.skill-reach.probe.sources */
export interface Sources {
  readonly repositories: readonly string[];
  readonly pluginDirs: readonly string[];
}

const reasonOf = (cause: unknown): string => {
  if (cause instanceof Error) {
    return cause.message;
  }
  return String(cause);
};

const probeOptions = Effect.fn("probeOptions")(function* probeOptions(
  debugFile: string,
  workspace: string,
  sources: Sources,
) {
  const path = yield* Path.Path;
  return {
    cwd: workspace,
    maxTurns: 1,
    debugFile,
    persistSession: false,
    additionalDirectories: pipe(
      sources.repositories,
      Arr.map((repository) => path.join(workspace, repository)),
    ),
    plugins: pipe(
      sources.pluginDirs,
      Arr.map((pluginDir): SdkPluginConfig => ({ type: "local", path: path.resolve(pluginDir) })),
    ),
  } satisfies Options;
});

const probeRun = Effect.fn("probeRun")(function* probeRun(workspace: string, sources: Sources) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* fs.makeTempDirectoryScoped({ prefix: "skill-reach-" });
  const log = path.join(directory, "debug.log");
  const options = yield* probeOptions(log, workspace, sources);
  const init = yield* Stream.fromAsyncIterable(query({ prompt: "ok", options }), reasonOf).pipe(
    Stream.filter(isInit),
    Stream.runHead,
  );
  const debug = yield* fs.readFileString(log);
  return { init, debug };
}, Effect.scoped);

/** @internal */
export const probeOf = Effect.fn("probeOf")(function* probeOf(workspace: string, sources: Sources) {
  const { init, debug } = yield* probeRun(workspace, sources);
  const now = yield* DateTime.now;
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
    takenAt: now.pipe(DateTime.formatIso, Str.takeLeft(DATE_LENGTH)),
  } satisfies Probe;
});
