import type { SessionMessage, ToolResultSummary, ToolUseSummary } from "claude-code";

import { reductionRatio } from "./compaction-apply.ts";
import type { HookConfig } from "./compaction-config.ts";
import { decisionLogLines, percent, summarize } from "./compaction-report.ts";
import { resultsOf } from "./compaction-types.ts";
import type { Message, ToolResult, ToolUse } from "./compaction-types.ts";
import type { CompactResult } from "./compaction.ts";
import { log, notify } from "./engine.ts";
import type { Engine } from "./engine.ts";
import { Array as Arr, Effect, Option, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-session.toast-ms */
export const TOAST_MS = 15_000;
/** @hime5 cc-jev-pruner.hooks-compaction-session.ui-log-max-chars */
const UI_LOG_MAX_CHARS = 4096;

const toolUseSummary = (tool: ToolUse): ToolUseSummary => {
  const base = { tool_use_id: tool.tool_use_id, tool: tool.tool, input: { ...tool.input } };
  const text = pipe(
    Option.fromUndefinedOr(tool.text),
    Option.match({ onNone: () => ({}), onSome: (value) => ({ text: value }) }),
  );
  const error = pipe(
    Option.fromUndefinedOr(tool.isError),
    Option.match({ onNone: () => ({}), onSome: (value) => ({ isError: value }) }),
  );
  return { ...base, ...text, ...error };
};

const toolResultSummary = (result: ToolResult): ToolResultSummary => ({
  tool_use_id: result.tool_use_id,
  text: result.text,
  isError: result.isError,
});

const ownOr =
  <Value, Own>(own: ReadonlyMap<Value, Own>, rebuild: (value: Value) => Own) =>
  (value: Value): Own =>
    Option.getOrElse(Option.fromUndefinedOr(own.get(value)), () => rebuild(value));

export const toSessionMessages = (
  input: readonly SessionMessage[],
  output: readonly Message[],
): readonly SessionMessage[] => {
  const messages = new Map<Message, SessionMessage>(
    pipe(
      input,
      Arr.map((message) => [message, message] as const),
    ),
  );
  const uses = new Map<ToolUse, ToolUseSummary>(
    pipe(
      input,
      Arr.flatMap((message) =>
        pipe(
          message.toolUses,
          Arr.map((tool) => [tool, tool] as const),
        ),
      ),
    ),
  );
  const results = new Map<ToolResult, ToolResultSummary>(
    pipe(
      input,
      Arr.flatMap((message) =>
        pipe(
          resultsOf(message),
          Arr.map((result) => [result, result] as const),
        ),
      ),
    ),
  );
  const rebuild = (message: Message): SessionMessage => {
    const rebuilt = {
      role: message.role,
      text: message.text,
      toolUses: pipe(message.toolUses, Arr.map(ownOr(uses, toolUseSummary))),
    };
    const own = pipe(resultsOf(message), Arr.map(ownOr(results, toolResultSummary)));
    if (Arr.isReadonlyArrayNonEmpty(own)) {
      return { ...rebuilt, toolResults: own };
    }
    return rebuilt;
  };
  return pipe(output, Arr.map(ownOr(messages, rebuild)));
};

/** @hime5 cc-jev-pruner.hooks-compaction-session.compact-outcome */
export type CompactOutcome =
  | { readonly kind: "compacted"; readonly messages: readonly SessionMessage[] }
  | { readonly kind: "fallback" };

export const FALLBACK: CompactOutcome = { kind: "fallback" };

export const logDecisions = (result: CompactResult): Effect.Effect<void, never, Engine> => {
  const lines = pipe(
    decisionLogLines(result, UI_LOG_MAX_CHARS),
    Arr.map((line) => log(line)),
  );
  return Effect.asVoid(Effect.all(lines, { concurrency: 1 }));
};

/** @hime5 cc-jev-pruner.hooks-compaction-session.compacting */
export interface Compacting {
  readonly messages: readonly SessionMessage[];
  readonly config: HookConfig;
  readonly result: CompactResult;
}

export const outcomeOf = Effect.fn("outcomeOf")(function* outcomeOf(compacting: Compacting) {
  const { messages, config, result } = compacting;
  if (reductionRatio(result.stats) < config.minReductionRatio) {
    yield* notify(
      `fallback to built-in summary (below ${percent(config.minReductionRatio)} minimum: ${summarize(result)})`,
      TOAST_MS,
    );
    return FALLBACK;
  }
  const kept = toSessionMessages(messages, result.messages);
  yield* notify(
    `kept ${String(kept.length)}/${String(messages.length)} messages, no summary (${summarize(result)})`,
    TOAST_MS,
  );
  return { kind: "compacted", messages: kept } satisfies CompactOutcome;
});
