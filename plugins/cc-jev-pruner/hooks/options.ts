import { Option, Predicate, Record as Rec, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-options.options */
export type Options = Readonly<Record<string, unknown>>;

export const numberOption = (options: Options, key: string): Option.Option<number> =>
  pipe(
    Rec.get(options, key),
    Option.filter((value) => Predicate.isNumber(value)),
    Option.filter((value) => Number.isFinite(value)),
  );
