import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Console, Effect, FileSystem, Option, Path, Schema, pipe } from "effect";
import { Command, Flag } from "effect/cli";

import { batchKindsOf, otelEventsOf } from "./live-otel.ts";
import type { Received } from "./live-otel.ts";
import { runCase } from "./live-run.ts";
import type { Settings } from "./live-run.ts";
import { score, tally } from "./live-score.ts";
import type { LiveCase, Score, Tally, Trace } from "./live-score.ts";
import { sink } from "./live-sink.ts";
import { transcriptToolsOf } from "./live-trace.ts";

const VERSION = "0.0.0";
const INDENT = 2;
const NONE = 0;
const MAX_TURNS = 12;
const FLUSH = "3 seconds";

const LiveCases = Schema.Struct({
  id: Schema.String,
  prompt: Schema.String,
  expect: Schema.Array(Schema.String),
}).pipe(Schema.Array, Schema.fromJsonString);

const TallySchema = Schema.Struct({
  cases: Schema.Finite,
  expected: Schema.Finite,
  suggested: Schema.Finite,
  read: Schema.Finite,
  beforeAction: Schema.Finite,
  named: Schema.Finite,
  controlsWithDocs: Schema.Finite,
  controlsSuggested: Schema.Finite,
  costUsd: Schema.Finite,
});
const SummaryFile = Schema.Struct({ label: Schema.String, tally: TallySchema }).pipe(
  Schema.fromJsonString,
);

const encodePretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: INDENT }));

interface Options {
  readonly cases: Option.Option<string>;
  readonly pluginDir: readonly string[];
  readonly cwd: string;
  readonly out: string;
  readonly label: string;
  readonly model: Option.Option<string>;
  readonly maxTurns: number;
  readonly compare: readonly string[];
}

const plainScore = (each: Score): Readonly<Record<string, unknown>> => ({
  ...each,
  firstActionAt: Option.getOrUndefined(each.firstActionAt),
  expectations: pipe(
    each.expectations,
    Arr.map((expectation) => ({
      ...expectation,
      readAt: Option.getOrUndefined(expectation.readAt),
    })),
  ),
});

const writeJson = Effect.fn("writeJson")(function* writeJson(file: string, value: unknown) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* encodePretty(value);
  yield* fs.writeFileString(file, `${text}\n`);
});

const tallyLine = (label: string, each: Tally): string =>
  `${label}: 期待 ${each.expected} 件のうち 提示 ${each.suggested}・読んだ ${each.read}・変更前に読んだ ${each.beforeAction}・返事で名指し ${each.named}／対照 ${each.controlsWithDocs} 件で手順を読み、${each.controlsSuggested} 件で提示された／$${each.costUsd.toFixed(INDENT)}`;

const casesIn = Effect.fn("casesIn")(function* casesIn(casesFile: string) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(casesFile);
  return yield* Schema.decodeEffect(LiveCases)(text);
});

const settingsOf = Effect.fn("settingsOf")(function* settingsOf(options: Options, sinkUrl: string) {
  const path = yield* Path.Path;
  return {
    cwd: path.resolve(options.cwd),
    pluginDirs: pipe(
      options.pluginDir,
      Arr.map((dir) => path.resolve(dir)),
    ),
    model: options.model,
    maxTurns: options.maxTurns,
    sinkUrl,
  } satisfies Settings;
});

interface Run {
  readonly liveCase: LiveCase;
  readonly messages: readonly unknown[];
  readonly trace: Trace;
  readonly transcript: readonly { readonly message: unknown }[];
}

const scored = Effect.fn("scored")(function* scored(
  out: string,
  run: Run,
  received: readonly Received[],
) {
  const path = yield* Path.Path;
  const each = {
    ...score(run.liveCase, run.trace, {
      otel: otelEventsOf(received),
      batchKinds: batchKindsOf(received, run.trace.session),
    }),
    transcriptTools: transcriptToolsOf(
      pipe(
        run.transcript,
        Arr.map((entry) => entry.message),
      ),
    ),
  };
  yield* writeJson(path.join(out, `${run.liveCase.id}.json`), {
    score: plainScore(each),
    trace: run.trace,
    messages: run.messages,
    transcript: run.transcript,
  });
  return each;
});

const runAll = Effect.fn("runAll")(function* runAll(options: Options, casesFile: string) {
  const cases = yield* casesIn(casesFile);
  const opened = yield* sink;
  const settings = yield* settingsOf(options, opened.url);
  const runs = yield* Effect.forEach(
    cases,
    (liveCase) =>
      runCase(liveCase, settings).pipe(
        Effect.tap(() => Effect.sleep(FLUSH)),
        Effect.map((run): Run => ({ liveCase, ...run })),
      ),
    { concurrency: 1 },
  );
  const received = yield* opened.received;
  return { runs, received };
}, Effect.scoped);

const measure = Effect.fn("measure")(function* measure(options: Options, casesFile: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(options.out, { recursive: true });
  const { runs, received } = yield* runAll(options, casesFile);
  const scores = yield* Effect.forEach(runs, (run) => scored(options.out, run, received), {
    concurrency: 1,
  });
  const result = tally(scores);
  yield* writeJson(path.join(options.out, "received.json"), received);
  yield* writeJson(path.join(options.out, "summary.json"), {
    label: options.label,
    tally: result,
    scores: pipe(scores, Arr.map(plainScore)),
  });
  return yield* Console.log(tallyLine(options.label, result));
});

const compared = Effect.fn("compared")(function* compared(files: readonly string[]) {
  const fs = yield* FileSystem.FileSystem;
  const summaries = yield* Effect.forEach(
    files,
    Effect.fn("summaryOf")(function* summaryOf(file) {
      const text = yield* fs.readFileString(file);
      return yield* Schema.decodeEffect(SummaryFile)(text);
    }),
    { concurrency: 1 },
  );
  return yield* Console.log(
    pipe(
      summaries,
      Arr.map((summary) => tallyLine(summary.label, summary.tally)),
      Arr.join("\n"),
    ),
  );
});

const run = Effect.fn("run")(function* run(options: Options) {
  if (Arr.isReadonlyArrayNonEmpty(options.compare)) {
    return yield* compared(options.compare);
  }
  return yield* Option.match(options.cases, {
    onNone: () => Console.error("pass --cases <file>, or --compare <summary.json> twice"),
    onSome: (casesFile) => measure(options, casesFile),
  });
});

const command = Command.make(
  "skill-reach-live",
  {
    cases: Flag.String("cases").pipe(
      Flag.withDescription("The JSON file of live cases"),
      Flag.optional,
    ),
    pluginDir: Flag.String("plugin-dir").pipe(
      Flag.withDescription("A plugin directory to load, repeatable"),
      Flag.atLeast(NONE),
    ),
    cwd: Flag.String("cwd").pipe(
      Flag.withDescription("The directory each session works in"),
      Flag.withDefault("."),
    ),
    out: Flag.String("out").pipe(
      Flag.withDescription("The directory to write the results to"),
      Flag.withDefault("skill-reach-live"),
    ),
    label: Flag.String("label").pipe(
      Flag.withDescription("The name of this run in the summary"),
      Flag.withDefault("run"),
    ),
    model: Flag.String("model").pipe(Flag.withDescription("The model to run"), Flag.optional),
    maxTurns: Flag.Int("max-turns").pipe(
      Flag.withDescription("The most turns a session may take"),
      Flag.withDefault(MAX_TURNS),
    ),
    compare: Flag.String("compare").pipe(
      Flag.withDescription("A summary.json to compare, repeatable"),
      Flag.atLeast(NONE),
    ),
  },
  run,
);

runMain("skill-reach-live")(Command.run(command, { version: VERSION }));
