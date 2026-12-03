import { jsonText } from "./backend.ts";
import type { ConversationMessage, OutputHistoryCall, OutputHistoryEntry } from "./bash-history.ts";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "./vendor/effect.js";

export const NONE = 0;
export const ONE = 1;
export const TWO = 2;
export const THREE = 3;

export const message = (
  role: ConversationMessage["role"],
  text: string,
  extra: Partial<ConversationMessage> = {},
): ConversationMessage => ({ role, text, toolUses: [], ...extra });

export const run = <Value, Failure>(effect: Effect.Effect<Value, Failure>): Promise<Value> =>
  Effect.runPromise(effect);

export const entryAt = (
  entries: readonly OutputHistoryEntry[],
  index: number,
): Option.Option<OutputHistoryEntry> => pipe(entries, Arr.get(index));

export const callOf = (
  entry: Option.Option<OutputHistoryEntry>,
): Option.Option<OutputHistoryCall> =>
  pipe(
    entry,
    Option.flatMap((found) => Arr.head(found.tool_calls ?? [])),
  );

export const callResult = (entry: Option.Option<OutputHistoryEntry>): string =>
  pipe(
    callOf(entry),
    Option.map((call) => call.result),
    Option.getOrElse(() => ""),
  );

export const callInput = (entry: Option.Option<OutputHistoryEntry>): string =>
  pipe(
    callOf(entry),
    Option.map((call) => call.input),
    Option.getOrElse(() => ""),
  );

export const resultOf = (entry: Option.Option<OutputHistoryEntry>): string =>
  pipe(
    entry,
    Option.flatMap((found) => Arr.head(found.tool_results ?? [])),
    Option.map((result) => result.result),
    Option.getOrElse(() => ""),
  );

const LINES = 200;
const WORDS = 55;

export const OUTPUT = Arr.join(
  Arr.makeBy(LINES, (index) => `module ${String(index)}: ${Str.repeat(WORDS)("cache ")}`),
  "\n",
);

const WithHistory = Schema.Struct({ history: Schema.Unknown });
const decodeHistory = Schema.decodeUnknownOption(WithHistory);

export const historyTextOf = (state: object): string =>
  pipe(
    decodeHistory(state),
    Option.map((found) => jsonText(found.history)),
    Option.getOrElse(() => ""),
  );
