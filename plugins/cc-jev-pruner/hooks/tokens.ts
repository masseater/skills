import { Array as Arr, Number as Num, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-tokens.pieces */
const PIECES = /(?<alpha>[A-Za-z]+)|(?<digits>\d+)|(?<other>[^\sA-Za-z\d])/gu;
/** @hime5 cc-jev-pruner.hooks-tokens.digit */
const DIGIT = /\d/gu;
/** @hime5 cc-jev-pruner.hooks-tokens.digits-per-token */
const DIGITS_PER_TOKEN = 2;
/** @hime5 cc-jev-pruner.hooks-tokens.letters-per-token */
const LETTERS_PER_TOKEN = 6;
/** @hime5 cc-jev-pruner.hooks-tokens.symbol-tokens */
const SYMBOL_TOKENS = 0.9;
/** @hime5 cc-jev-pruner.hooks-tokens.one */
const ONE = 1;

const groupOf = (match: RegExpMatchArray, key: string): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(match.groups),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups[key])),
  );

const pieceTokens = (match: RegExpMatchArray): number =>
  pipe(
    groupOf(match, "digits"),
    Option.map((digits) => Str.length(digits) / DIGITS_PER_TOKEN),
    Option.orElse(() =>
      Option.map(
        groupOf(match, "alpha"),
        (alpha) => ONE + Math.floor((Str.length(alpha) - ONE) / LETTERS_PER_TOKEN),
      ),
    ),
    Option.getOrElse(() => SYMBOL_TOKENS),
  );

const matchesOf = (pattern: RegExp, text: string): readonly RegExpMatchArray[] =>
  Arr.fromIterable(Str.matchAll(pattern)(text));

export const estimateTokens = (text: string): number => {
  const pieces = pipe(
    matchesOf(PIECES, text),
    Arr.map((value) => pieceTokens(value)),
  );
  return Math.ceil(Num.sumAll(pieces));
};

export const estimateStateTokens = (text: string): number =>
  estimateTokens(text) + matchesOf(DIGIT, text).length / DIGITS_PER_TOKEN;
