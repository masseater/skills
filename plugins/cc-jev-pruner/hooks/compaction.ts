import { applyDecisions, messageChars } from "./compaction-apply.ts";
import { collectToolCalls } from "./compaction-calls.ts";
import { batchCalls, decideCall, questionsFor, resolveOptions } from "./compaction-options.ts";
import type {
  CallAnswer,
  CallDecision,
  CallReason,
  CompactOptions,
  ResolvedCompactOptions,
} from "./compaction-options.ts";
import { fitState } from "./compaction-state.ts";
import type { CompactionState, Message, ToolCall } from "./compaction-types.ts";
import { now } from "./engine.ts";
import { noulOf } from "./jev.ts";
import type { Answers, Ask, JevFailed, Questions } from "./jev.ts";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Record as Rec,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction.one */
const ONE = 1;
const KEEP_ALL: CallAnswer = { keepCall: ONE, keepResult: ONE };

/** @hime5 cc-jev-pruner.hooks-compaction.compact-stats */
export interface CompactStats {
  readonly messagesBefore: number;
  readonly messagesAfter: number;
  readonly charsBefore: number;
  readonly charsAfter: number;
  readonly calls: number;
  readonly kept: number;
  readonly resultsDropped: number;
  readonly callsDropped: number;
  readonly pinned: number;
  readonly stateTokens: number;
  readonly stateStage: string;
  readonly requests: number;
  readonly ms: number;
}

/** @hime5 cc-jev-pruner.hooks-compaction.compact-result */
export interface CompactResult {
  readonly messages: readonly Message[];
  readonly decisions: readonly CallDecision[];
  readonly stats: CompactStats;
}

const mergedQuestions = (batch: readonly ToolCall[]): Questions =>
  Rec.fromEntries(
    pipe(
      batch,
      Arr.flatMap((call) => Rec.toEntries(questionsFor(call))),
    ),
  );

const answerFor = (
  answers: Answers,
  call: ToolCall,
): Effect.Effect<readonly [string, CallAnswer], JevFailed> =>
  Effect.map(
    Effect.all(
      {
        keepCall: noulOf(answers, `call_${call.id}`),
        keepResult: noulOf(answers, `result_${call.id}`),
      },
      { concurrency: "unbounded" },
    ),
    (answer) => [call.id, answer] as const,
  );

const askBatch = Effect.fn("askBatch")(function* askBatch(
  ask: Ask,
  state: CompactionState,
  batch: readonly ToolCall[],
) {
  const answers = yield* ask(state, mergedQuestions(batch));
  const pending = pipe(
    batch,
    Arr.map((call) => answerFor(answers, call)),
  );
  return yield* Effect.all(pending, { concurrency: "unbounded" });
});

const countOf = (decisions: readonly CallDecision[], reason: CallReason): number =>
  pipe(
    decisions,
    Arr.filter((decision) => decision.reason === reason),
  ).length;

const totalChars = (messages: readonly Message[]): number =>
  Num.sumAll(
    pipe(
      messages,
      Arr.map((value) => messageChars(value)),
    ),
  );

/** @hime5 cc-jev-pruner.hooks-compaction.scored */
interface Scored {
  readonly answers: ReadonlyMap<string, CallAnswer>;
  readonly tokens: number;
  readonly stage: string;
  readonly requests: number;
}

/** @hime5 cc-jev-pruner.hooks-compaction.scoring */
interface Scoring {
  readonly messages: readonly Message[];
  readonly calls: readonly ToolCall[];
  readonly resolved: ResolvedCompactOptions;
}

const NOT_SCORED: Scored = { answers: new Map(), tokens: NONE, stage: "", requests: NONE };

const scoreCalls = Effect.fn("scoreCalls")(function* scoreCalls(ask: Ask, scoring: Scoring) {
  const { messages, calls, resolved } = scoring;
  const candidates = pipe(
    calls,
    Arr.filter((call) => !call.pinned),
  );
  if (Arr.isReadonlyArrayEmpty(candidates)) {
    return NOT_SCORED;
  }
  const fitted = yield* fitState(messages, calls, resolved);
  const batches = yield* batchCalls(candidates, fitted.tokens, resolved.maxRequestTokens);
  const pending = pipe(
    batches,
    Arr.map((batch) => askBatch(ask, fitted.state, batch)),
  );
  const answered = yield* Effect.all(pending, { concurrency: "unbounded" });
  return {
    answers: new Map(Arr.flatten(answered)),
    tokens: fitted.tokens,
    stage: fitted.stage,
    requests: batches.length,
  };
});

/** @hime5 cc-jev-pruner.hooks-compaction.outcome */
interface Outcome {
  readonly messages: readonly Message[];
  readonly kept: readonly Message[];
  readonly decisions: readonly CallDecision[];
}

const statsOf = (outcome: Outcome, scored: Scored): Omit<CompactStats, "ms"> => ({
  messagesBefore: outcome.messages.length,
  messagesAfter: outcome.kept.length,
  charsBefore: totalChars(outcome.messages),
  charsAfter: totalChars(outcome.kept),
  calls: outcome.decisions.length,
  kept: countOf(outcome.decisions, "kept"),
  resultsDropped: countOf(outcome.decisions, "result_dropped"),
  callsDropped: countOf(outcome.decisions, "call_dropped"),
  pinned: countOf(outcome.decisions, "pinned"),
  stateTokens: scored.tokens,
  stateStage: scored.stage,
  requests: scored.requests,
});

const answerOf = (scored: Scored, call: ToolCall): CallAnswer =>
  Option.getOrElse(Option.fromUndefinedOr(scored.answers.get(call.id)), () => KEEP_ALL);

export const compact = Effect.fn("compact")(function* compact(
  messages: readonly Message[],
  ask: Ask,
  options: CompactOptions,
) {
  const started = yield* now();
  const resolved = resolveOptions(options);
  const calls = collectToolCalls(messages, resolved.preserveRecentMessages);
  const scored = yield* scoreCalls(ask, { messages, calls, resolved });
  const decisions = pipe(
    calls,
    Arr.map((call) => decideCall(call, answerOf(scored, call), resolved.keepThreshold)),
  );
  const kept = applyDecisions(messages, {
    decisions,
    calls,
    headChars: resolved.truncateHeadChars,
  });
  const finished = yield* now();
  return {
    messages: kept,
    decisions,
    stats: { ...statsOf({ messages, kept, decisions }, scored), ms: finished - started },
  } satisfies CompactResult;
});
