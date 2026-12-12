import { Option, String as Str } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-tokens.digits-per-token */
const DIGITS_PER_TOKEN = 2;
/** @hime5 cc-jev-pruner.hooks-tokens.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-tokens.tenths */
const TENTHS = 10;
/** @hime5 cc-jev-pruner.hooks-tokens.word-tenths */
const WORD_TENTHS = 10;
/** @hime5 cc-jev-pruner.hooks-tokens.digit-tenths */
const DIGIT_TENTHS = 5;
/** @hime5 cc-jev-pruner.hooks-tokens.symbol-tenths */
const SYMBOL_TENTHS = 9;
/** @hime5 cc-jev-pruner.hooks-tokens.word */
const WORD = /[A-Za-z]+/gu;
/** @hime5 cc-jev-pruner.hooks-tokens.word-overflow */
const WORD_OVERFLOW = /[A-Za-z]{6}(?=[A-Za-z])/gu;
/** @hime5 cc-jev-pruner.hooks-tokens.digit */
const DIGIT = /[0-9]/gu;
/** @hime5 cc-jev-pruner.hooks-tokens.symbol */
const SYMBOL = /[^A-Za-z0-9\s]/gu;

/** @hime5 cc-jev-pruner.hooks-tokens.count */
interface Count {
  readonly tokens: number;
  readonly digits: number;
}

const matchesOf = (pattern: RegExp, text: string): number =>
  Option.match(Str.match(pattern)(text), { onNone: () => NONE, onSome: (found) => found.length });

const countOf = (text: string): Count => {
  const words = matchesOf(WORD, text) + matchesOf(WORD_OVERFLOW, text);
  const digits = matchesOf(DIGIT, text);
  const symbols = matchesOf(SYMBOL, text);
  const tenths = words * WORD_TENTHS + digits * DIGIT_TENTHS + symbols * SYMBOL_TENTHS;
  return { tokens: tenths / TENTHS, digits };
};

export const estimateTokens = (text: string): number => Math.ceil(countOf(text).tokens);

export const estimateStateTokens = (text: string): number => {
  const { tokens, digits } = countOf(text);
  return Math.ceil(tokens) + digits / DIGITS_PER_TOKEN;
};
