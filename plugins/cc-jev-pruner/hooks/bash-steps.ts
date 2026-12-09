import type { ToolCallResult } from "claude-code";

import type { BashConfig } from "./bash-config.ts";
import { recordOf } from "./bash-record.ts";
import type { BashRecord } from "./bash-record.ts";
import { classifyInformation } from "./bash-retention.ts";
import { looksSecret } from "./bash-secrets.ts";
import { skipWhen, traced } from "./bash-trace.ts";
import type { Skipped, TraceRef } from "./bash-trace.ts";
import { Engine } from "./engine.ts";
import { classifyOutput, exceedsOutputThreshold, looksBinary } from "./output-classify.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Effect, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-steps.bash-call */
export interface BashCall {
  readonly command: string;
  readonly toolUseId: string;
  readonly answer: ToolCallResult;
}

/** @hime5 cc-jev-pruner.hooks-bash-steps.bash-context */
export interface BashContext {
  readonly config: BashConfig;
  readonly options: Readonly<Record<string, unknown>>;
  readonly archives: () => ReadonlySet<string>;
}

/** @hime5 cc-jev-pruner.hooks-bash-steps.step */
export interface Step {
  readonly call: BashCall;
  readonly context: BashContext;
  readonly trace: TraceRef;
}

export const answeredRecord = (step: Step): Effect.Effect<BashRecord, Skipped> => {
  const { answer } = step.call;
  const denied = Predicate.isNotUndefined(answer.deny);
  return Effect.gen(function* answeredRecordOf() {
    yield* skipWhen(step.trace, "denied", denied);
    yield* skipWhen(step.trace, "tool_error", answer.isError === true);
    const record = recordOf(answer.result);
    yield* skipWhen(step.trace, "missing_result", Option.isNone(record));
    return Option.getOrThrow(record);
  });
};

const readOutput = Effect.fn("readOutput")(function* readOutput(record: BashRecord) {
  const engine = yield* Engine;
  if (Option.isNone(record.persisted)) {
    return record.stdout;
  }
  const path = record.persisted.value;
  return yield* Effect.promise(() => engine.read(path));
});

export const sourceOutput = Effect.fn("sourceOutput")(function* sourceOutput(
  step: Step,
  record: BashRecord,
) {
  const { call, context, trace } = step;
  const recovering = pipe(
    Arr.fromIterable(context.archives()),
    Arr.some((path) => Str.includes(path)(call.command)),
  );
  yield* skipWhen(trace, "archive_recovery", recovering);
  const disabled = Option.isSome(record.persisted) && !context.config.persistedOutputs;
  yield* skipWhen(trace, "persisted_disabled", disabled);
  yield* traced(trace, { stage: "read_output" });
  const output = yield* readOutput(record);
  const tokens = Option.liftPredicate(estimateTokens(output), () => context.config.diagnostics);
  yield* traced(trace, {
    sourceChars: Option.some(Str.length(output)),
    sourceEstimatedTokens: tokens,
  });
  return output;
});

const combinedOf = (record: BashRecord, output: string): string => {
  if (Option.isSome(record.persisted) || Str.isEmpty(record.stderr)) {
    return output;
  }
  return `${output}\n${record.stderr}`;
};

export const screenedOutput = Effect.fn("screenedOutput")(function* screenedOutput(
  step: Step,
  record: BashRecord,
  output: string,
) {
  const { call, context, trace } = step;
  yield* skipWhen(
    trace,
    "below_threshold",
    !exceedsOutputThreshold(output, context.config.minTokens),
  );
  yield* skipWhen(trace, "binary", looksBinary(output));
  yield* traced(trace, { informationCategory: Option.some(classifyInformation(output)) });
  yield* skipWhen(trace, "document", classifyOutput(call.command, output) === "document");
  const combined = combinedOf(record, output);
  yield* skipWhen(trace, "secret", looksSecret(call.command, combined));
  return combined;
});
