import { readAtom } from "./engine.ts";
import type { Engine } from "./engine.ts";
import type { Report } from "./report-state.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.surface.pane */
export const PANE = "cogload-full";
/** @hime5 cogload.hooks.surface.full-button */
export const FULL_BUTTON = "full";

const othersOf = (rest: readonly string[]): string =>
  Arr.match(rest, { onEmpty: () => "", onNonEmpty: (others) => ` ほか ${others.length} 件` });

export const lineOf = (current: Report): string =>
  Arr.matchLeft(current.ask, {
    onEmpty: () => `詳細 ${current.dropped} 件を省略 `,
    onNonEmpty: (first, rest) => `確認：${first}${othersOf(rest)} `,
  });

export const currentReport: Effect.Effect<Option.Option<Report>, never, Engine> = Effect.map(
  readAtom("report"),
  (stored) =>
    pipe(
      Option.fromNullishOr(stored),
      Option.filter(({ full }) => Str.isNonEmpty(full)),
    ),
);
