import { ARCHIVE_DIR } from "./bash-plan.ts";
import type { BashPlan } from "./bash-plan.ts";
import type { BashRecord } from "./bash-record.ts";
import type { Step } from "./bash-steps.ts";
import { traced } from "./bash-trace.ts";
import type { TraceRef } from "./bash-trace.ts";
import { Engine } from "./engine.ts";
import { askerOf } from "./jev.ts";
import type { Ask } from "./jev.ts";
import type { Tally } from "./request-log.ts";
import { Effect, Option } from "./vendor/effect.js";

const saveOutput = Effect.fn("saveOutput")(function* saveOutput(path: string, text: string) {
  const engine = yield* Engine;
  const ignore = `${ARCHIVE_DIR}/.gitignore`;
  const present = yield* Effect.promise(() => engine.exists(ignore));
  if (!present) {
    yield* Effect.promise(() => engine.write(ignore, "*\n"));
  }
  yield* Effect.promise(() => engine.write(path, text));
});

export const archivingAsk =
  (ask: Ask, archive: Effect.Effect<void, never, Engine>, trace: TraceRef): Ask =>
  (state, questions) =>
    Effect.gen(function* archived() {
      yield* traced(trace, { stage: "archive" });
      yield* archive;
      yield* traced(trace, { stage: "scoring" });
      return yield* ask(state, questions);
    });

export const archiveFor = (
  record: BashRecord,
  plan: BashPlan,
  combined: string,
): Effect.Effect<void, never, Engine> => {
  if (Option.isSome(record.persisted)) {
    return Effect.void;
  }
  return Option.match(plan.path, {
    onNone: () => Effect.void,
    onSome: (path) => saveOutput(path, combined),
  });
};

/** @hime5 cc-jev-pruner.hooks-bash-archive.scoring */
export interface Scoring {
  readonly step: Step;
  readonly record: BashRecord;
  readonly tally: Tally;
}

export const askFor = Effect.fn("askFor")(function* askFor(
  scoring: Scoring,
  plan: BashPlan,
  combined: string,
) {
  const archive = yield* Effect.cached(archiveFor(scoring.record, plan, combined));
  return archivingAsk(askerOf(plan.backend, scoring.tally), archive, scoring.step.trace);
});
