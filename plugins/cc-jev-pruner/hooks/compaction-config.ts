import type { CompactOptions } from "./compaction-options.ts";
import {
  Array as Arr,
  Option,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "./vendor/effect.js";

const COMPACT_NUMBER_KEYS = [
  "keepThreshold",
  "preserveRecentMessages",
  "maxStateTokens",
  "maxRequestTokens",
  "truncateHeadChars",
] as const;

export interface HookConfig {
  readonly compact: CompactOptions;
  readonly compactAtPercent: number;
  readonly minReductionRatio: number;
}

const HOOK_DEFAULTS = { compactAtPercent: 60, minReductionRatio: 0.25 };

export type Options = Readonly<Record<string, unknown>>;

const numberOption = (options: Options, key: string): Option.Option<number> =>
  pipe(
    Rec.get(options, key),
    Option.filter((value) => Predicate.isNumber(value)),
    Option.filter((value) => Number.isFinite(value)),
  );

const textOption = (options: Options, key: string): Option.Option<string> =>
  pipe(
    Rec.get(options, key),
    Option.filter((value) => Predicate.isString(value)),
    Option.filter((value) => Str.isNonEmpty(value)),
  );

export const resolveHookConfig = (options: Options): HookConfig => {
  const numbers = Rec.fromEntries(
    pipe(
      COMPACT_NUMBER_KEYS,
      Arr.flatMap((key) =>
        pipe(
          numberOption(options, key),
          Option.map((value) => [key, value] as const),
          Option.toArray,
        ),
      ),
    ),
  );
  const goal = pipe(
    textOption(options, "goal"),
    Option.match({ onNone: () => ({}), onSome: (text) => ({ goal: text }) }),
  );
  return {
    compact: { ...numbers, ...goal },
    compactAtPercent: Option.getOrElse(
      numberOption(options, "compactAtPercent"),
      () => HOOK_DEFAULTS.compactAtPercent,
    ),
    minReductionRatio: Option.getOrElse(
      numberOption(options, "minReductionRatio"),
      () => HOOK_DEFAULTS.minReductionRatio,
    ),
  };
};
