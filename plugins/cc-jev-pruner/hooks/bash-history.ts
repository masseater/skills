import { jsonText } from "./backend.js";
import type { HistoryToolCall, Role } from "./compaction-types.js";
import { Array as Arr, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-history.conversation-message */
export interface ConversationMessage {
  readonly role: Role;
  readonly text: string;
  readonly toolUses: readonly {
    readonly tool_use_id: string;
    readonly tool: string;
    readonly input: Readonly<Record<string, unknown>>;
    readonly text?: string;
    readonly result?: unknown;
    readonly isError?: boolean;
  }[];
  readonly toolResults?: readonly {
    readonly tool_use_id: string;
    readonly text: string;
    readonly result?: unknown;
    readonly isError?: boolean;
  }[];
}

/** @hime5 cc-jev-pruner.hooks-bash-history.part-field */
export type PartField = "text" | "tool_calls.input" | "tool_calls.result" | "tool_results.result";

/** @hime5 cc-jev-pruner.hooks-bash-history.output-history-call */
export type OutputHistoryCall = HistoryToolCall;

/** @hime5 cc-jev-pruner.hooks-bash-history.output-history-entry */
export interface OutputHistoryEntry {
  readonly index: number;
  readonly role: Role;
  readonly text: string;
  readonly tool_calls?: readonly OutputHistoryCall[];
  readonly tool_results?: readonly { readonly id: string; readonly result: string }[];
  readonly part?: {
    readonly field: PartField;
    readonly offset: number;
    readonly total_chars: number;
  };
}

/** @hime5 cc-jev-pruner.hooks-bash-history.see-results */
const SEE_RESULTS = "see tool_results with this id";
/** @hime5 cc-jev-pruner.hooks-bash-history.pending */
const PENDING = "pending";

/** @hime5 cc-jev-pruner.hooks-bash-history.resulting */
type Resulting = Readonly<{ text?: string; result?: unknown; isError?: boolean }>;

const resultText = (result: Resulting): string =>
  jsonText({
    text: result.text,
    data: result.result,
    isError: Option.getOrElse(Option.fromUndefinedOr(result.isError), () => false),
  });

const resultsIn = (message: ConversationMessage): NonNullable<ConversationMessage["toolResults"]> =>
  Option.getOrElse(Option.fromUndefinedOr(message.toolResults), () => []);

const embeddedResult = (tool: ConversationMessage["toolUses"][number]): Option.Option<string> =>
  Option.liftPredicate(
    resultText(tool),
    () =>
      Predicate.isNotUndefined(tool.text) ||
      Predicate.isNotUndefined(tool.result) ||
      Predicate.isNotUndefined(tool.isError),
  );

const callOf =
  (results: ReadonlyMap<string, string>) =>
  (tool: ConversationMessage["toolUses"][number]): OutputHistoryCall => {
    const embedded = embeddedResult(tool);
    const separate = Option.fromUndefinedOr(results.get(tool.tool_use_id));
    const seen = Option.exists(separate, (text) =>
      Option.match(embedded, { onNone: () => true, onSome: (own) => own === text }),
    );
    const result = pipe(
      Option.liftPredicate(SEE_RESULTS, () => seen),
      Option.orElse(() => embedded),
      Option.getOrElse(() => PENDING),
    );
    return { id: tool.tool_use_id, tool: tool.tool, input: jsonText(tool.input), result };
  };

export const historyEntries = (
  messages: readonly ConversationMessage[],
): readonly OutputHistoryEntry[] => {
  const results = new Map(
    pipe(
      messages,
      Arr.flatMap((message) =>
        pipe(
          resultsIn(message),
          Arr.map((result) => [result.tool_use_id, resultText(result)] as const),
        ),
      ),
    ),
  );
  return pipe(
    messages,
    Arr.flatMap((message, index): readonly OutputHistoryEntry[] => {
      const call = callOf(results);
      const toolCalls = pipe(
        message.toolUses,
        Arr.map((tool) => call(tool)),
      );
      const toolResults = pipe(
        resultsIn(message),
        Arr.map((result) => ({
          id: result.tool_use_id,
          result: resultText(result),
        })),
      );
      const entry = { index, role: message.role, text: message.text };
      if (
        Str.isEmpty(message.text) &&
        Arr.isReadonlyArrayEmpty(toolCalls) &&
        Arr.isReadonlyArrayEmpty(toolResults)
      ) {
        return [];
      }
      const calls = pipe(
        Option.liftPredicate(toolCalls, Arr.isReadonlyArrayNonEmpty),
        Option.match({ onNone: () => ({}), onSome: (own) => ({ tool_calls: own }) }),
      );
      const own = pipe(
        Option.liftPredicate(toolResults, Arr.isReadonlyArrayNonEmpty),
        Option.match({ onNone: () => ({}), onSome: (value) => ({ tool_results: value }) }),
      );
      return [{ ...entry, ...calls, ...own }];
    }),
  );
};
