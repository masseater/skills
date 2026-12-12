import { jsonText } from "./backend.js";
import { historyEntries } from "./bash-history.js";
import type { ConversationMessage, OutputHistoryEntry, PartField } from "./bash-history.js";
import { foldLeft } from "./fold.js";
import { estimateStateTokens } from "./tokens.js";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

const taggedError = Schema.TaggedError;

export class FragmentTooLarge extends taggedError<
  FragmentTooLarge,
  { readonly brand: unique symbol }
>()("FragmentTooLarge", { reason: Schema.String }) {}

/** @hime5 cc-jev-pruner.hooks-bash-history-split.high-surrogate */
const HIGH_SURROGATE = /[\uD800-\uDBFF]/u;
/** @hime5 cc-jev-pruner.hooks-bash-history-split.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-history-split.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-bash-history-split.half */
const HALF = 2;

const tokensOf = (entries: readonly OutputHistoryEntry[]): number =>
  estimateStateTokens(jsonText(entries));

/** @hime5 cc-jev-pruner.hooks-bash-history-split.field */
interface Field {
  readonly text: string;
  readonly field: PartField;
  readonly make: (text: string) => OutputHistoryEntry;
}

const fragmentOf =
  (field: Field, offset: number) =>
  (length: number): OutputHistoryEntry => ({
    ...field.make(Str.slice(offset, offset + length)(field.text)),
    part: { field: field.field, offset, total_chars: Str.length(field.text) },
  });

const longestFitting = (fits: (length: number) => boolean, low: number, high: number): number => {
  if (low >= high) {
    return low;
  }
  const middle = Math.ceil((low + high) / HALF);
  if (fits(middle)) {
    return longestFitting(fits, middle, high);
  }
  return longestFitting(fits, low, middle - ONE);
};

const fittingBounds = (
  fits: (length: number) => boolean,
  low: number,
  limit: number,
): readonly [number, number] => {
  const probe = Num.clamp(low * HALF, { minimum: ONE, maximum: limit });
  if (probe <= low) {
    return [low, low];
  }
  if (!fits(probe)) {
    return [low, probe - ONE];
  }
  if (probe === limit) {
    return [probe, probe];
  }
  return fittingBounds(fits, probe, limit);
};

const longestWithin = (fits: (length: number) => boolean, limit: number): number => {
  const [low, high] = fittingBounds(fits, NONE, limit);
  return longestFitting(fits, low, high);
};

const avoidSplitSurrogate = (text: string, offset: number, length: number): number => {
  const last = Str.charAt(offset + length - ONE)(text);
  const splits =
    length > NONE &&
    Option.exists(last, (char) => HIGH_SURROGATE.test(char)) &&
    offset + length < Str.length(text);
  if (splits) {
    return length - ONE;
  }
  return length;
};

const atLineEnd = (text: string, offset: number, length: number): number => {
  if (offset + length >= Str.length(text)) {
    return length;
  }
  const newline = Str.lastIndexOf("\n", offset + length - ONE)(text);
  return Option.match(newline, {
    onNone: () => length,
    onSome: (at) => {
      if (at >= offset + length / HALF) {
        return at - offset + ONE;
      }
      return length;
    },
  });
};

const splitField = (
  field: Field,
  maxTokens: number,
): Effect.Effect<readonly OutputHistoryEntry[], FragmentTooLarge> => {
  const total = Str.length(field.text);
  const fits = (part: OutputHistoryEntry): boolean => tokensOf([part]) <= maxTokens;
  const from = (offset: number): Effect.Effect<readonly OutputHistoryEntry[], FragmentTooLarge> => {
    const fragment = fragmentOf(field, offset);
    const found = longestWithin((length) => fits(fragment(length)), total - offset);
    const length = avoidSplitSurrogate(field.text, offset, found);
    if ((length === NONE && offset < total) || !fits(fragment(length))) {
      return Effect.fail(
        FragmentTooLarge.make({
          reason: `history fragment cannot fit in ${String(maxTokens)} tokens`,
        }),
      );
    }
    const taken = atLineEnd(field.text, offset, length);
    const next = offset + taken;
    if (next >= total) {
      return Effect.succeed([fragment(taken)]);
    }
    return Effect.map(from(next), (rest) => [fragment(taken), ...rest]);
  };
  return from(NONE);
};

const fieldsOf = (entry: OutputHistoryEntry): readonly Field[] => {
  const base = { index: entry.index, role: entry.role, text: "" };
  const text: readonly Field[] = pipe(
    Option.liftPredicate(entry.text, Str.isNonEmpty),
    Option.map((value): Field => ({
      text: value,
      field: "text",
      make: (part) => ({ ...base, text: part }),
    })),
    Option.toArray,
  );
  const calls = pipe(
    Option.getOrElse(Option.fromUndefinedOr(entry.tool_calls), () => []),
    Arr.flatMap((call): readonly Field[] => [
      {
        text: call.input,
        field: "tool_calls.input",
        make: (input) => ({ ...base, tool_calls: [{ ...call, input, result: "" }] }),
      },
      {
        text: call.result,
        field: "tool_calls.result",
        make: (result) => ({ ...base, tool_calls: [{ ...call, input: "", result }] }),
      },
    ]),
  );
  const results = pipe(
    Option.getOrElse(Option.fromUndefinedOr(entry.tool_results), () => []),
    Arr.map((result): Field => ({
      text: result.result,
      field: "tool_results.result",
      make: (part) => ({ ...base, tool_results: [{ id: result.id, result: part }] }),
    })),
  );
  return [...text, ...calls, ...results];
};

const splitEntry = (
  entry: OutputHistoryEntry,
  maxTokens: number,
): Effect.Effect<readonly OutputHistoryEntry[], FragmentTooLarge> => {
  if (tokensOf([entry]) <= maxTokens) {
    return Effect.succeed([entry]);
  }
  const pending = pipe(
    fieldsOf(entry),
    Arr.map((field) => splitField(field, maxTokens)),
  );
  return Effect.map(Effect.all(pending, { concurrency: "unbounded" }), (parts) =>
    Arr.flatten(parts),
  );
};

/** @hime5 cc-jev-pruner.hooks-bash-history-split.segmenting */
interface Segmenting {
  readonly done: readonly (readonly OutputHistoryEntry[])[];
  readonly current: readonly OutputHistoryEntry[];
}

const addFragment =
  (maxTokens: number) =>
  (segmenting: Segmenting, fragment: OutputHistoryEntry): Segmenting => {
    const grown = [...segmenting.current, fragment];
    if (Arr.isReadonlyArrayNonEmpty(segmenting.current) && tokensOf(grown) > maxTokens) {
      return { done: [...segmenting.done, segmenting.current], current: [fragment] };
    }
    return { ...segmenting, current: grown };
  };

export const splitHistory = Effect.fn("splitHistory")(function* splitHistory(
  messages: readonly ConversationMessage[],
  maxTokens: number,
) {
  const pending = pipe(
    historyEntries(messages),
    Arr.map((entry) => splitEntry(entry, maxTokens)),
  );
  const fragments = yield* Effect.all(pending, { concurrency: "unbounded" });
  const segmenting = foldLeft(
    Arr.flatten(fragments),
    { done: [], current: [] } satisfies Segmenting,
    addFragment(maxTokens),
  );
  if (
    Arr.isReadonlyArrayNonEmpty(segmenting.current) ||
    Arr.isReadonlyArrayEmpty(segmenting.done)
  ) {
    return [...segmenting.done, segmenting.current];
  }
  return segmenting.done;
});
