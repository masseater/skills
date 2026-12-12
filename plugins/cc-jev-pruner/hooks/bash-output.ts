import type { ToolCallResult } from "claude-code";

import { askFor } from "./bash-archive.js";
import type { Scoring } from "./bash-archive.js";
import { planned } from "./bash-plan.js";
import { publishedRecord } from "./bash-record.js";
import { answeredRecord, screenedOutput, sourceOutput } from "./bash-steps.js";
import type { Step } from "./bash-steps.js";
import { pruningOf, report, skipWhen, traced } from "./bash-trace.js";
import { trimOutput } from "./output-trim.js";
import type { Tally } from "./request-log.js";
import { Effect, Option, String as Str } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-output.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-output.one */
const ONE = 1;

const trimmedBy = Effect.fn("trimmedBy")(function* trimmedBy(
  scoring: Scoring,
  output: string,
  combined: string,
) {
  const { step, record } = scoring;
  const plan = yield* planned(step, record, combined);
  yield* traced(step.trace, { stage: "scoring" });
  const ask = yield* askFor(scoring, plan, combined);
  const input = {
    command: step.call.command,
    goal: plan.goal,
    output,
    fullOutputPath: plan.path,
    messages: plan.messages,
  };
  const result = yield* trimOutput(input, ask, {
    ...step.context.config,
    maxChars: Option.getOrElse(plan.maxChars, () => NONE),
    compactMarkers: true,
    maxScoringRequests: plan.requestLimit - ONE,
  });
  yield* traced(step.trace, { pruning: pruningOf(result) });
  yield* skipWhen(step.trace, result.decision, !result.trimmed);
  return { plan, result };
});

const published = Effect.fn("published")(function* published(
  scoring: Scoring,
  output: string,
  combined: string,
) {
  const { plan, result } = yield* trimmedBy(scoring, output, combined);
  yield* traced(scoring.step.trace, {
    stage: "publish",
    hookStdoutCharsAfter: Option.some(Str.length(result.output)),
  });
  yield* report(result);
  const answer: ToolCallResult = { result: publishedRecord(scoring.record, result.output) };
  return { path: plan.path, answer };
});

export const trimmedAnswer = Effect.fn("trimmedAnswer")(function* trimmedAnswer(
  step: Step,
  tally: Tally,
) {
  const record = yield* answeredRecord(step);
  const output = yield* sourceOutput(step, record);
  const combined = yield* screenedOutput(step, record, output);
  return yield* published({ step, record, tally }, output, combined);
});
