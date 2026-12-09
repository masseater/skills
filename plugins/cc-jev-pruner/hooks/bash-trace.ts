import { jsonText } from "./backend.ts";
import type { InformationCategory } from "./bash-retention.ts";
import { log, toast } from "./engine.ts";
import type { Engine } from "./engine.ts";
import type { TrimResult } from "./output-types.ts";
import { Array as Arr, Effect, Option, Ref, Schema, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-trace.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-trace.toast-ms */
const TOAST_MS = 8000;
/** @hime5 cc-jev-pruner.hooks-bash-trace.decimals */
const DECIMALS = 2;
/** @hime5 cc-jev-pruner.hooks-bash-trace.version */
const VERSION = 1;

const taggedError = Schema.TaggedError;

export class Skipped extends taggedError<Skipped, { readonly brand: unique symbol }>()("Skipped", {
  decision: Schema.String,
}) {}

/** @hime5 cc-jev-pruner.hooks-bash-trace.pruning */
export interface Pruning {
  readonly chunks: number;
  readonly kept: number;
  readonly dropped: number;
  readonly withinChunkOnly: boolean;
}

const NOT_PRUNED: Pruning = { chunks: NONE, kept: NONE, dropped: NONE, withinChunkOnly: false };

export const pruningOf = (result: TrimResult): Pruning => ({
  chunks: result.chunks,
  kept: result.kept,
  dropped: result.dropped,
  withinChunkOnly: result.trimmed && result.dropped === NONE,
});

/** @hime5 cc-jev-pruner.hooks-bash-trace.trace */
export interface Trace {
  readonly decision: string;
  readonly stage: string;
  readonly model: string;
  readonly informationCategory: Option.Option<InformationCategory>;
  readonly sourceChars: Option.Option<number>;
  readonly sourceEstimatedTokens: Option.Option<number>;
  readonly modelVisibleBudgetChars: Option.Option<number>;
  readonly requestLimit: Option.Option<number>;
  readonly hookStdoutCharsAfter: Option.Option<number>;
  readonly pruning: Pruning;
}

/** @hime5 cc-jev-pruner.hooks-bash-trace.before */
export interface Before {
  readonly toolUseId: string;
  readonly persisted: boolean;
  readonly modelVisibleCharsBefore: Option.Option<number>;
  readonly hookStdoutCharsBefore: Option.Option<number>;
  readonly hookStderrCharsBefore: Option.Option<number>;
  readonly started: number;
}

export const initialTrace = (
  decision: string,
  hookStdoutCharsAfter: Option.Option<number>,
): Trace => ({
  decision,
  stage: "result",
  model: "",
  informationCategory: Option.none(),
  sourceChars: Option.none(),
  sourceEstimatedTokens: Option.none(),
  modelVisibleBudgetChars: Option.none(),
  requestLimit: Option.none(),
  hookStdoutCharsAfter,
  pruning: NOT_PRUNED,
});

/** @hime5 cc-jev-pruner.hooks-bash-trace.trace-ref */
export type TraceRef = Ref.Ref<Trace>;

export const traced = (trace: TraceRef, change: Partial<Trace>): Effect.Effect<void> =>
  Ref.update(trace, (current) => ({ ...current, ...change }));

export const skipWhen = (
  trace: TraceRef,
  decision: string,
  condition: boolean,
): Effect.Effect<void, Skipped> =>
  Effect.andThen(traced(trace, { decision }), () => {
    if (condition) {
      return Effect.fail(Skipped.make({ decision }));
    }
    return Effect.void;
  });

const stderrAfter = (before: Before, trace: Trace): Option.Option<number> => {
  if (trace.decision === "pruned" && before.persisted) {
    return pipe(
      before.hookStderrCharsBefore,
      Option.map(() => NONE),
    );
  }
  return before.hookStderrCharsBefore;
};

/** @hime5 cc-jev-pruner.hooks-bash-trace.ending */
export interface Ending {
  readonly before: Before;
  readonly trace: Trace;
  readonly requests: number;
  readonly finished: number;
}

export const diagnosticLine = (ending: Ending): string => {
  const { before, trace } = ending;
  return `fast-jev-output decision ${jsonText({
    version: VERSION,
    toolUseId: before.toolUseId,
    decision: trace.decision,
    stage: trace.stage,
    informationCategory: Option.getOrNull(trace.informationCategory),
    persisted: before.persisted,
    modelVisibleCharsBefore: Option.getOrNull(before.modelVisibleCharsBefore),
    modelVisibleBudgetChars: Option.getOrNull(trace.modelVisibleBudgetChars),
    sourceChars: Option.getOrNull(trace.sourceChars),
    sourceEstimatedTokens: Option.getOrNull(trace.sourceEstimatedTokens),
    hookStdoutCharsBefore: Option.getOrNull(before.hookStdoutCharsBefore),
    hookStdoutCharsAfter: Option.getOrNull(trace.hookStdoutCharsAfter),
    hookStderrCharsBefore: Option.getOrNull(before.hookStderrCharsBefore),
    hookStderrCharsAfter: Option.getOrNull(stderrAfter(before, trace)),
    ...trace.pruning,
    requests: ending.requests,
    requestLimit: Option.getOrNull(trace.requestLimit),
    elapsedMs: ending.finished - before.started,
  })}`;
};

export const logDiagnostics = (ending: Ending): Effect.Effect<void, never, Engine> =>
  log(diagnosticLine(ending));

export const report = (result: TrimResult): Effect.Effect<void, never, Engine> =>
  Effect.gen(function* reported() {
    const after = String(Str.length(result.output));
    const scores = pipe(
      result.scores,
      Arr.map((score) => score.toFixed(DECIMALS)),
      Arr.join(","),
    );
    yield* log(
      `bash output: kept ${String(result.kept)}/${String(result.chunks)} chunks (${String(result.charsBefore)}→${after} chars) scores=${scores}`,
    );
    yield* toast(`trimmed Bash output ${String(result.charsBefore)}→${after} chars`, TOAST_MS);
  });
