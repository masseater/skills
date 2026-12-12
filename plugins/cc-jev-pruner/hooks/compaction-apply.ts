import { jsonOf } from "./compaction-calls.js";
import type { CallAction, CallDecision } from "./compaction-options.js";
import { resultsOf } from "./compaction-types.js";
import type { Message, ToolCall, ToolResult, ToolUse } from "./compaction-types.js";
import {
  Array as Arr,
  Number as Num,
  Option,
  Predicate,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-apply.truncate-margin */
const TRUNCATE_MARGIN = 120;
/** @hime5 cc-jev-pruner.hooks-compaction-apply.unserializable-chars */
const UNSERIALIZABLE_CHARS = 20;
/** @hime5 cc-jev-pruner.hooks-compaction-apply.none */
const NONE = 0;

const truncatedResultText = (text: string, isError: boolean, headChars: number): string => {
  if (Str.length(text) <= headChars + TRUNCATE_MARGIN) {
    return text;
  }
  const head = pipe(
    Option.liftPredicate(headChars, (chars) => chars > NONE),
    Option.match({ onNone: () => "", onSome: (chars) => `${Str.takeLeft(chars)(text)}\n` }),
  );
  const error = pipe(
    Option.liftPredicate(" (error)", () => isError),
    Option.getOrElse(() => ""),
  );
  return `${head}[fast-jev-compaction truncated ${String(Str.length(text) - headChars)} chars of this tool result${error}; re-run the tool if needed]`;
};

/** @hime5 cc-jev-pruner.hooks-compaction-apply.actions */
type Actions = ReadonlyMap<string, CallAction>;

const actionsOf = (decisions: readonly CallDecision[], calls: readonly ToolCall[]): Actions => {
  const byId = new Map(
    pipe(
      calls,
      Arr.map((call) => [call.id, call] as const),
    ),
  );
  return new Map(
    pipe(
      decisions,
      Arr.filter((decision) => decision.action !== "keep"),
      Arr.flatMap((decision) =>
        pipe(
          Option.fromUndefinedOr(byId.get(decision.id)),
          Option.map((call) => [call.tool_use_id, decision.action] as const),
          Option.toArray,
        ),
      ),
    ),
  );
};

const actionOf = (actions: Actions, id: string): Option.Option<CallAction> =>
  Option.fromUndefinedOr(actions.get(id));

const isAction = (actions: Actions, id: string, action: CallAction): boolean =>
  Option.contains(actionOf(actions, id), action);

const shortenedUse =
  (actions: Actions, headChars: number) =>
  (tool: ToolUse): ToolUse => {
    if (!isAction(actions, tool.tool_use_id, "drop_result")) {
      return tool;
    }
    const original = Option.getOrElse(Option.fromUndefinedOr(tool.text), () => "");
    const text = truncatedResultText(original, Predicate.isNotUndefined(tool.isError), headChars);
    if (original === text) {
      return tool;
    }
    const base = { tool_use_id: tool.tool_use_id, tool: tool.tool, input: tool.input, text };
    if (Predicate.isNotUndefined(tool.isError)) {
      return { ...base, isError: tool.isError };
    }
    return base;
  };

const shortenedResult =
  (actions: Actions, headChars: number) =>
  (result: ToolResult): ToolResult => {
    if (!isAction(actions, result.tool_use_id, "drop_result")) {
      return result;
    }
    const text = truncatedResultText(result.text, result.isError, headChars);
    if (text === result.text) {
      return result;
    }
    return { tool_use_id: result.tool_use_id, text, isError: result.isError };
  };

const touchedBy = (actions: Actions, message: Message): boolean =>
  pipe(
    message.toolUses,
    Arr.some((tool) => actions.has(tool.tool_use_id)),
  ) ||
  pipe(
    resultsOf(message),
    Arr.some((result) => actions.has(result.tool_use_id)),
  );

const sameItems = <Item>(left: readonly Item[], right: readonly Item[]): boolean =>
  left.length === right.length &&
  pipe(
    left,
    Arr.every((item, index) => item === right[index]),
  );

const keptUses = (actions: Actions, headChars: number, message: Message): readonly ToolUse[] => {
  const shorten = shortenedUse(actions, headChars);
  return pipe(
    message.toolUses,
    Arr.filter((tool) => !isAction(actions, tool.tool_use_id, "drop_call")),
    Arr.map((tool) => shorten(tool)),
  );
};

const keptResults = (
  actions: Actions,
  headChars: number,
  message: Message,
): readonly ToolResult[] => {
  const shorten = shortenedResult(actions, headChars);
  return pipe(
    resultsOf(message),
    Arr.filter((result) => !isAction(actions, result.tool_use_id, "drop_call")),
    Arr.map((result) => shorten(result)),
  );
};

const isBlank = (message: Message): boolean =>
  Str.isEmpty(Str.trim(message.text)) &&
  Arr.isReadonlyArrayEmpty(message.toolUses) &&
  Arr.isReadonlyArrayEmpty(resultsOf(message));

const rebuiltMessage = (
  actions: Actions,
  headChars: number,
  message: Message,
): readonly Message[] => {
  const toolUses = keptUses(actions, headChars, message);
  const toolResults = keptResults(actions, headChars, message);
  if (sameItems(toolUses, message.toolUses) && sameItems(toolResults, resultsOf(message))) {
    return [message];
  }
  const rebuilt: Message = { role: message.role, text: message.text, toolUses, toolResults };
  if (isBlank(rebuilt)) {
    return [];
  }
  if (Arr.isReadonlyArrayNonEmpty(toolResults)) {
    return [rebuilt];
  }
  return [{ role: message.role, text: message.text, toolUses }];
};

/** @hime5 cc-jev-pruner.hooks-compaction-apply.applying */
export interface Applying {
  readonly decisions: readonly CallDecision[];
  readonly calls: readonly ToolCall[];
  readonly headChars: number;
}

export const applyDecisions = (
  messages: readonly Message[],
  applying: Applying,
): readonly Message[] => {
  const actions = actionsOf(applying.decisions, applying.calls);
  return pipe(
    messages,
    Arr.flatMap((message) => {
      if (!touchedBy(actions, message)) {
        return [message];
      }
      return rebuiltMessage(actions, applying.headChars, message);
    }),
  );
};

const inputChars = (tool: ToolUse): number =>
  pipe(
    jsonOf(tool.input),
    Option.map((value) => Str.length(value)),
    Option.getOrElse(() => UNSERIALIZABLE_CHARS),
  );

export const messageChars = (message: Message): number =>
  Str.length(message.text) +
  Num.sumAll(
    pipe(
      message.toolUses,
      Arr.map((value) => inputChars(value)),
    ),
  ) +
  Num.sumAll(
    pipe(
      resultsOf(message),
      Arr.map((result) => Str.length(result.text)),
    ),
  );

export const reductionRatio = (stats: {
  readonly charsBefore: number;
  readonly charsAfter: number;
}): number => {
  if (stats.charsBefore === NONE) {
    return NONE;
  }
  return (stats.charsBefore - stats.charsAfter) / stats.charsBefore;
};
