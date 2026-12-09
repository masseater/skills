import { runMain } from "@r_masseater/masseater-utils/node-main";
import { cacheRootEffect } from "@r_masseater/masseater-utils/plugin-kit";
import {
  Array as Arr,
  Clock,
  Duration,
  Effect,
  FileSystem,
  Path,
  Ref,
  Runtime,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import { Command, Flag } from "effect/cli";
import { ChildProcess } from "effect/process";

import { CACHE_SEGMENTS, ensureRuntime } from "#/hooks/lib/runtime.ts";

import { strongestFirst } from "./report.ts";
import type { Pair } from "./report.ts";
import { cappedBy, countOf, sweepRoot, warm } from "./runs.ts";
import type { Counter, Work } from "./runs.ts";
import { plan, sourceFiles, unitName, warmTargets } from "./units.ts";
import type { Unit } from "./units.ts";

/** @hime5 cross-similar-code.similar-code-sweep.default-budget-minutes */
const DEFAULT_BUDGET_MINUTES = 150;
/** @hime5 cross-similar-code.similar-code-sweep.one */
const ONE = 1;
/** @hime5 cross-similar-code.similar-code-sweep.none */
const NONE = 0;
/** @hime5 cross-similar-code.similar-code-sweep.version */
const VERSION = "0.0.0";
/** @hime5 cross-similar-code.similar-code-sweep.indent */
const INDENT = 2;

const encodePretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: INDENT }));

const taggedError = Schema.TaggedError;

class SweepIncomplete extends taggedError<SweepIncomplete, { readonly brand: unique symbol }>()(
  "SweepIncomplete",
  { out: Schema.String },
) {
  public override readonly [Runtime.errorExitCode] = ONE;
  public override readonly [Runtime.errorReported] = false;
}

/** @hime5 cross-similar-code.similar-code-sweep.clones */
type Clones = ReadonlyMap<string, string>;

/** @hime5 cross-similar-code.similar-code-sweep.state */
interface State {
  readonly roots: readonly (readonly Unit[])[];
  readonly unresolved: readonly (readonly Unit[])[];
  readonly failed: readonly string[];
  readonly skipped: readonly string[];
  readonly pairs: readonly Pair[];
  readonly finished: boolean;
}

const listFiles = Effect.fn("listFiles")(function* listFiles(clone: string) {
  const handle = yield* ChildProcess.make("git", ["-C", clone, "ls-files", "-z"], {
    stdin: "ignore",
  });
  const listing = yield* handle.stdout.pipe(Stream.decodeText(), Stream.mkString);
  return sourceFiles(listing);
}, Effect.scoped);

const clonesIn = Effect.fn("clonesIn")(function* clonesIn(reposDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const names = yield* fs.readDirectory(reposDir);
  const visible = pipe(
    names,
    Arr.filter((name) => !Str.startsWith(".")(name)),
  );
  const directories = yield* Effect.filter(
    visible,
    (name) =>
      fs.stat(path.join(reposDir, name)).pipe(Effect.map((info) => info.type === "Directory")),
    { concurrency: "unbounded" },
  );
  return new Map(
    pipe(
      directories,
      Arr.map((name) => [name, path.join(reposDir, name)] as const),
    ),
  );
});

const namesOf = (units: readonly Unit[]): readonly string[] =>
  pipe(
    units,
    Arr.map((unit) => unitName(unit)),
  );

const isComplete = (state: State): boolean =>
  state.finished &&
  Arr.isReadonlyArrayEmpty(state.failed) &&
  Arr.isReadonlyArrayEmpty(state.unresolved) &&
  Arr.isReadonlyArrayEmpty(state.skipped);

/** @hime5 cross-similar-code.similar-code-sweep.run */
interface Run {
  readonly out: string;
  readonly startedAt: number;
  readonly deadline: number;
  readonly state: Ref.Ref<State>;
}

const save = Effect.fn("save")(function* save(run: Run) {
  const fs = yield* FileSystem.FileSystem;
  const state = yield* Ref.get(run.state);
  const now = yield* Clock.currentTimeMillis;
  const result = {
    complete: isComplete(state),
    finished: state.finished,
    elapsedMinutes: Math.round(Duration.toMinutes(Duration.millis(now - run.startedAt))),
    roots: pipe(
      state.roots,
      Arr.map((units) => namesOf(units)),
    ),
    unresolved: pipe(
      state.unresolved,
      Arr.map((units) => namesOf(units)),
    ),
    failedPhases: pipe(state.failed, Arr.dedupe),
    skipped: pipe(state.skipped, Arr.dedupe),
    pairs: strongestFirst(state.pairs),
  };
  const text = yield* Effect.orDie(encodePretty(result));
  yield* fs.writeFileString(run.out, text);
});

const overBudget = (run: Run): Effect.Effect<boolean> =>
  Clock.currentTimeMillis.pipe(Effect.map((now) => now >= run.deadline));

const record = Effect.fn("record")(function* record(run: Run, change: (state: State) => State) {
  yield* Ref.update(run.state, change);
  yield* save(run);
});

const warmAll = Effect.fn("warmAll")(function* warmAll(
  run: Run,
  counter: Counter,
  units: readonly Unit[],
) {
  const targets = yield* Effect.all(
    pipe(
      units,
      Arr.map((unit) => warmTargets(unit, (part) => countOf(counter, part))),
    ),
    { concurrency: 1 },
  );
  yield* Effect.all(
    pipe(
      Arr.flatten(targets),
      Arr.map((target) =>
        Effect.flatMap(overBudget(run), (isOver) => {
          if (isOver) {
            const skipped = `not embedded before the budget ended: ${unitName(target)}`;
            return record(run, (state) => ({ ...state, skipped: [...state.skipped, skipped] }));
          }
          return Effect.flatMap(warm(counter.work, target), (failed) =>
            record(run, (state) => ({ ...state, failed: [...state.failed, ...failed] })),
          );
        }),
      ),
    ),
    { concurrency: 1 },
  );
});

const sweepAll = Effect.fn("sweepAll")(function* sweepAll(
  run: Run,
  work: Work,
  roots: readonly (readonly Unit[])[],
) {
  yield* Effect.all(
    pipe(
      roots,
      Arr.map((units) =>
        Effect.flatMap(overBudget(run), (isOver) => {
          if (isOver) {
            const skipped = `not compared before the budget ended: ${Arr.join(namesOf(units), " + ")}`;
            return record(run, (state) => ({ ...state, skipped: [...state.skipped, skipped] }));
          }
          return Effect.flatMap(sweepRoot(work, units), (swept) =>
            record(run, (state) => ({
              ...state,
              roots: [...state.roots, units],
              pairs: [...state.pairs, ...swept.pairs],
              failed: [...state.failed, ...swept.failed],
            })),
          );
        }),
      ),
    ),
    { concurrency: 1 },
  );
});

/** @hime5 cross-similar-code.similar-code-sweep.options */
interface Options {
  readonly repos: string;
  readonly out: string;
  readonly budgetMinutes: number;
}

const startRun = Effect.fn("startRun")(function* startRun({ out, budgetMinutes }: Options) {
  const path = yield* Path.Path;
  const startedAt = yield* Clock.currentTimeMillis;
  const state = yield* Ref.make<State>({
    roots: [],
    unresolved: [],
    failed: [],
    skipped: [],
    pairs: [],
    finished: false,
  });
  const deadline = startedAt + Duration.toMillis(Duration.minutes(budgetMinutes));
  return { out: path.resolve(out), startedAt, deadline, state } satisfies Run;
});

const workFor = Effect.fn("workFor")(function* workFor(clones: Clones) {
  const path = yield* Path.Path;
  const root = yield* cacheRootEffect(CACHE_SEGMENTS);
  const bin = yield* ensureRuntime();
  const counter = yield* Ref.make(NONE);
  return { dir: path.join(root, "work"), bin, counter, clones } satisfies Work;
});

const unitsOf = Effect.fn("unitsOf")(function* unitsOf(clones: Clones) {
  return yield* Effect.all(
    pipe(
      Arr.fromIterable(clones),
      Arr.map(([repo, clone]) =>
        Effect.map(listFiles(clone), (files): Unit => ({ repo, dir: "", shallow: false, files })),
      ),
    ),
    { concurrency: "unbounded" },
  );
});

const prepare = Effect.fn("prepare")(function* prepare(options: Options) {
  const path = yield* Path.Path;
  const run = yield* startRun(options);
  const clones = yield* clonesIn(path.resolve(options.repos));
  const units = yield* unitsOf(clones);
  const work = yield* workFor(clones);
  const counts = yield* Ref.make<ReadonlyMap<string, number>>(new Map());
  const limit = yield* Ref.make(NONE);
  return { run, units, work, counter: { work, counts, limit } satisfies Counter };
});

const sweep = Effect.fn("sweep")(function* sweep(options: Options) {
  const { run, units, work, counter } = yield* prepare(options);
  yield* save(run);
  yield* warmAll(run, counter, units);
  const planned = yield* plan(units, (candidate) => cappedBy(counter, candidate));
  yield* record(run, (state) => ({ ...state, unresolved: planned.unresolved }));
  yield* sweepAll(run, work, planned.roots);
  yield* record(run, (state) => ({ ...state, finished: true }));
  return yield* Ref.get(run.state).pipe(
    Effect.filterOrFail(isComplete, () => SweepIncomplete.make({ out: run.out })),
  );
});

/** @hime5 cross-similar-code.similar-code-sweep.command */
const command = Command.make(
  "sweep",
  {
    repos: Flag.String("repos").pipe(Flag.withDescription("The directory of checkouts")),
    out: Flag.String("out").pipe(Flag.withDescription("The result JSON file")),
    budgetMinutes: Flag.Finite("budget-minutes").pipe(
      Flag.withDescription("Minutes to spend before skipping the rest"),
      Flag.withDefault(DEFAULT_BUDGET_MINUTES),
    ),
  },
  sweep,
);

command.pipe(Command.run({ version: VERSION }), runMain("cross-similar-code"));
