import { jsonOf } from "./compaction-calls.js";
import type { ToolCall } from "./compaction-types.js";
import { foldLeft } from "./fold.js";
import type { Questions } from "./jev.js";
import { estimateTokens } from "./tokens.js";
import { Array as Arr, Effect, Option, Schema, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-options.compact-options */
export interface CompactOptions {
  readonly goal?: string;
  readonly keepThreshold?: number;
  readonly preserveRecentMessages?: number;
  readonly maxStateTokens?: number;
  readonly maxRequestTokens?: number;
  readonly truncateHeadChars?: number;
}

/** @hime5 cc-jev-pruner.hooks-compaction-options.resolved-compact-options */
export interface ResolvedCompactOptions {
  readonly goal: string;
  readonly keepThreshold: number;
  readonly preserveRecentMessages: number;
  readonly maxStateTokens: number;
  readonly maxRequestTokens: number;
  readonly truncateHeadChars: number;
}

/** @hime5 cc-jev-pruner.hooks-compaction-options.call-answer */
export interface CallAnswer {
  readonly keepCall: number;
  readonly keepResult: number;
}

/** @hime5 cc-jev-pruner.hooks-compaction-options.call-action */
export type CallAction = "keep" | "drop_result" | "drop_call";
/** @hime5 cc-jev-pruner.hooks-compaction-options.call-reason */
export type CallReason = "pinned" | "kept" | "result_dropped" | "call_dropped";

/** @hime5 cc-jev-pruner.hooks-compaction-options.call-decision */
export interface CallDecision extends CallAnswer {
  readonly id: string;
  readonly tool: string;
  readonly action: CallAction;
  readonly reason: CallReason;
}

const taggedError = Schema.TaggedError;

export class NoRoomForQuestions extends taggedError<
  NoRoomForQuestions,
  { readonly brand: unique symbol }
>()("NoRoomForQuestions", { reason: Schema.String }) {}

export const DEFAULT_OPTIONS: ResolvedCompactOptions = {
  goal: "",
  keepThreshold: 0.5,
  preserveRecentMessages: 6,
  maxStateTokens: 15_000,
  maxRequestTokens: 30_000,
  truncateHeadChars: 300,
};

/** @hime5 cc-jev-pruner.hooks-compaction-options.request-overhead-tokens */
const REQUEST_OVERHEAD_TOKENS = 20;
/** @hime5 cc-jev-pruner.hooks-compaction-options.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction-options.one */
const ONE = 1;

const finite = (value: number | undefined, fallback: number): number =>
  pipe(
    Option.fromUndefinedOr(value),
    Option.filter((number) => Number.isFinite(number)),
    Option.getOrElse(() => fallback),
  );

const atLeast = (minimum: number, value: number): number => Math.max(minimum, value);

export const resolveOptions = (options: CompactOptions): ResolvedCompactOptions => ({
  goal: Option.getOrElse(Option.fromUndefinedOr(options.goal), () => DEFAULT_OPTIONS.goal),
  keepThreshold: finite(options.keepThreshold, DEFAULT_OPTIONS.keepThreshold),
  preserveRecentMessages: atLeast(
    NONE,
    Math.floor(finite(options.preserveRecentMessages, DEFAULT_OPTIONS.preserveRecentMessages)),
  ),
  maxStateTokens: atLeast(ONE, finite(options.maxStateTokens, DEFAULT_OPTIONS.maxStateTokens)),
  maxRequestTokens: atLeast(
    ONE,
    finite(options.maxRequestTokens, DEFAULT_OPTIONS.maxRequestTokens),
  ),
  truncateHeadChars: atLeast(
    NONE,
    Math.floor(finite(options.truncateHeadChars, DEFAULT_OPTIONS.truncateHeadChars)),
  ),
});

export const questionsFor = (call: ToolCall): Questions => ({
  [`call_${call.id}`]: {
    type: "noul",
    instructions: `Tool call ${call.id} (${call.tool}) should stay in the history: knowing this call was made, with its input, still matters for what the assistant does next`,
  },
  [`result_${call.id}`]: {
    type: "noul",
    instructions: `The full output of tool call ${call.id} (${call.tool}, ${String(call.resultChars)} chars) should stay in the history verbatim: the assistant still needs its contents and re-running the tool would not do`,
  },
});

const questionTokens = (call: ToolCall): number => {
  const text = Option.getOrElse(jsonOf(questionsFor(call)), () => "");
  return estimateTokens(text);
};

/** @hime5 cc-jev-pruner.hooks-compaction-options.batching */
interface Batching {
  readonly done: readonly (readonly ToolCall[])[];
  readonly current: readonly ToolCall[];
  readonly tokens: number;
}

const addCall =
  (budget: number) =>
  (batching: Batching, call: ToolCall): Batching => {
    const tokens = questionTokens(call);
    if (Arr.isReadonlyArrayNonEmpty(batching.current) && batching.tokens + tokens > budget) {
      return { done: [...batching.done, batching.current], current: [call], tokens };
    }
    return { ...batching, current: [...batching.current, call], tokens: batching.tokens + tokens };
  };

export const batchCalls = (
  calls: readonly ToolCall[],
  stateTokens: number,
  maxRequestTokens: number,
): Effect.Effect<readonly (readonly ToolCall[])[], NoRoomForQuestions> => {
  const budget = maxRequestTokens - stateTokens - REQUEST_OVERHEAD_TOKENS;
  const tooLarge = pipe(
    calls,
    Arr.some((call) => questionTokens(call) > budget),
  );
  if (tooLarge) {
    return Effect.fail(
      NoRoomForQuestions.make({
        reason: `state leaves no room for questions (~${String(stateTokens)} of ${String(maxRequestTokens)} tokens)`,
      }),
    );
  }
  const add = addCall(budget);
  const empty: Batching = { done: [], current: [], tokens: NONE };
  const batching = foldLeft(calls, empty, add);
  const last = pipe(
    Option.liftPredicate(batching.current, Arr.isReadonlyArrayNonEmpty),
    Option.toArray,
  );
  return Effect.succeed([...batching.done, ...last]);
};

export const decideCall = (
  call: Pick<ToolCall, "id" | "tool" | "pinned">,
  answer: CallAnswer,
  keepThreshold: number,
): CallDecision => {
  const base = { id: call.id, tool: call.tool, ...answer };
  if (call.pinned) {
    return { ...base, action: "keep", reason: "pinned" };
  }
  if (answer.keepResult >= keepThreshold) {
    return { ...base, action: "keep", reason: "kept" };
  }
  if (answer.keepCall >= keepThreshold) {
    return { ...base, action: "drop_result", reason: "result_dropped" };
  }
  return { ...base, action: "drop_call", reason: "call_dropped" };
};
