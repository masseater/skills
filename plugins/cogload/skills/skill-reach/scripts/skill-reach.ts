import { runMain } from "@r_masseater/masseater-utils/node-main";
import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  Option,
  Path,
  Runtime,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { Command, Flag } from "effect/cli";

import { evaluate } from "./evaluate.ts";
import { probeOf } from "./probe.ts";
import type { Verdict } from "./reach.ts";
import { report } from "./report.ts";
import type { Report } from "./report.ts";
import { contextOf, entryOf } from "./sources.ts";

/** @hime5 cogload.skill-reach.skill-reach.version */
const VERSION = "0.0.0";
/** @hime5 cogload.skill-reach.skill-reach.indent */
const INDENT = 2;
/** @hime5 cogload.skill-reach.skill-reach.one */
const ONE = 1;
/** @hime5 cogload.skill-reach.skill-reach.none */
const NONE = 0;

/** @hime5 cogload.skill-reach.skill-reach.reach-case */
const ReachCase = Schema.Struct({
  id: Schema.String,
  date: Schema.String,
  instruction: Schema.String,
  rule: Schema.String,
  markers: Schema.Array(Schema.String),
  source: Schema.String,
});
/** @hime5 cogload.skill-reach.skill-reach.reach-cases */
const ReachCases = ReachCase.pipe(Schema.Array, Schema.fromJsonString);

/** @hime5 cogload.skill-reach.skill-reach.probe-file */
const ProbeFile = Schema.Struct({
  claudeVersion: Schema.String,
  cwd: Schema.String,
  addDirs: Schema.Array(Schema.String),
  names: Schema.Array(Schema.String),
  listingCount: Schema.Finite,
  listingChars: Schema.Finite,
  budget: Schema.Finite,
  takenAt: Schema.String,
}).pipe(Schema.fromJsonString);

const encodePretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: INDENT }));

const taggedError = Schema.TaggedError;

class MissingInput extends taggedError<MissingInput, { readonly brand: unique symbol }>()(
  "MissingInput",
  { hint: Schema.String },
) {
  public override readonly [Runtime.errorExitCode] = ONE;
}

/** @hime5 cogload.skill-reach.skill-reach.options */
interface Options {
  readonly cases: Option.Option<string>;
  readonly probe: Option.Option<string>;
  readonly takeProbe: Option.Option<string>;
  readonly workspace: string;
  readonly repositories: string;
  readonly pluginDir: readonly string[];
  readonly json: boolean;
}

const plainVerdict = (verdict: Verdict): Readonly<Record<string, unknown>> => ({
  ...verdict,
  routedRank: Option.getOrUndefined(verdict.routedRank),
  descriptionRank: Option.getOrUndefined(verdict.descriptionRank),
  chunkRank: Option.getOrUndefined(verdict.chunkRank),
});

const takeProbe = Effect.fn("takeProbe")(function* takeProbe(
  options: Options,
  workspace: string,
  out: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const repositories = pipe(Str.split(",")(options.repositories), Arr.filter(Str.isNonEmpty));
  const probe = yield* probeOf(workspace, { repositories, pluginDirs: options.pluginDir });
  const text = yield* encodePretty(probe);
  yield* fs.writeFileString(out, `${text}\n`);
});

const measured = Effect.fn("measured")(function* measured(
  workspace: string,
  casesFile: string,
  probeFile: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const casesText = yield* fs.readFileString(casesFile);
  const cases = yield* Schema.decodeEffect(ReachCases)(casesText);
  const probeText = yield* fs.readFileString(probeFile);
  const probe = yield* Schema.decodeEffect(ProbeFile)(probeText);
  const entries = yield* Effect.forEach(
    probe.names,
    (name) => entryOf(name, workspace, probe.addDirs),
    { concurrency: 1 },
  );
  const context = yield* contextOf(entries, probe.budget);
  const verdicts = pipe(
    cases,
    Arr.map((reachCase) => evaluate(reachCase, context)),
  );
  return { cases, probe, context, verdicts };
});

const printedText = Effect.fn("printedText")(function* printedText(json: boolean, result: Report) {
  if (!json) {
    return Str.trimEnd(report(result));
  }
  return yield* encodePretty(pipe(result.verdicts, Arr.map(plainVerdict)));
});

const printed = Effect.fn("printed")(function* printed(options: Options, workspace: string) {
  const inputs = Option.all({ cases: options.cases, probe: options.probe });
  if (Option.isNone(inputs)) {
    return yield* MissingInput.make({
      hint: "pass --cases <file> and --probe <file>, or --take-probe <file> to take a probe",
    });
  }
  const result = yield* measured(workspace, inputs.value.cases, inputs.value.probe);
  const text = yield* printedText(options.json, result);
  return yield* Console.log(text);
});

const run = Effect.fn("run")(function* run(options: Options) {
  const path = yield* Path.Path;
  const workspace = path.resolve(options.workspace);
  if (Option.isSome(options.takeProbe)) {
    return yield* takeProbe(options, workspace, options.takeProbe.value);
  }
  return yield* printed(options, workspace);
});

/** @hime5 cogload.skill-reach.skill-reach.command */
const command = Command.make(
  "skill-reach",
  {
    cases: Flag.String("cases").pipe(
      Flag.withDescription("The JSON file of reach cases"),
      Flag.optional,
    ),
    probe: Flag.String("probe").pipe(
      Flag.withDescription("The JSON file a probe wrote"),
      Flag.optional,
    ),
    takeProbe: Flag.String("take-probe").pipe(
      Flag.withDescription("Take a probe and write it to this file"),
      Flag.optional,
    ),
    workspace: Flag.String("workspace").pipe(
      Flag.withDescription("The directory that holds the repositories"),
      Flag.withDefault("."),
    ),
    repositories: Flag.String("repositories").pipe(
      Flag.withDescription("Comma-separated repository directories to add"),
      Flag.withDefault(""),
    ),
    pluginDir: Flag.String("plugin-dir").pipe(
      Flag.withDescription("A plugin directory to load, repeatable"),
      Flag.atLeast(NONE),
    ),
    json: Flag.Boolean("json").pipe(
      Flag.withDescription("Print the verdicts as JSON"),
      Flag.withDefault(false),
    ),
  },
  run,
);

command.pipe(Command.run({ version: VERSION }), runMain("skill-reach"));
