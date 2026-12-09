import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 cogload.related-skills.lib.tokenize.stopwords */
const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "do",
  "for",
  "from",
  "how",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "that",
  "the",
  "this",
  "to",
  "use",
  "used",
  "using",
  "when",
  "with",
  "you",
  "your",
  "not",
  "can",
  "will",
  "should",
  "what",
  "which",
  "md",
  "ts",
  "js",
  "json",
  "skill",
  "skills",
]);

/** @hime5 cogload.related-skills.lib.tokenize.japanese-stopwords */
const JAPANESE_STOPWORDS = new Set(["スキ", "キル"]);

/** @hime5 cogload.related-skills.lib.tokenize.japanese */
const JAPANESE = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}ー]+/gu;
/** @hime5 cogload.related-skills.lib.tokenize.hiragana-only */
const HIRAGANA_ONLY = /^[\p{Script=Hiragana}ー]+$/u;
/** @hime5 cogload.related-skills.lib.tokenize.camel */
const CAMEL = /(?<lower>[a-z0-9])(?<upper>[A-Z])/gu;
/** @hime5 cogload.related-skills.lib.tokenize.not-word */
const NOT_WORD = /[^a-z0-9]+/u;
/** @hime5 cogload.related-skills.lib.tokenize.shortest-word */
const SHORTEST_WORD = 2;
/** @hime5 cogload.related-skills.lib.tokenize.pair */
const PAIR = 2;
/** @hime5 cogload.related-skills.lib.tokenize.single */
const SINGLE = 1;

const latinTokens = (text: string): readonly string[] =>
  pipe(
    text,
    Str.replaceAll(CAMEL, "$<lower> $<upper>"),
    Str.toLowerCase,
    Str.split(NOT_WORD),
    Arr.filter((word) => word.length >= SHORTEST_WORD && !STOPWORDS.has(word)),
  );

const bigramsOf = (chars: readonly string[]): readonly string[] =>
  pipe(
    Arr.zip(chars, Arr.drop(chars, SINGLE)),
    Arr.map(([left, right]) => `${left}${right}`),
    Arr.filter((bigram) => !HIRAGANA_ONLY.test(bigram) && !JAPANESE_STOPWORDS.has(bigram)),
  );

const runTokens = (run: string): readonly string[] => {
  const chars = Arr.fromIterable(run);
  if (chars.length < PAIR) {
    return pipe(
      Option.liftPredicate(run, (single) => !HIRAGANA_ONLY.test(single)),
      Option.toArray,
    );
  }
  return bigramsOf(chars);
};

const japaneseTokens = (text: string): readonly string[] =>
  pipe(
    Str.match(JAPANESE)(text),
    Option.map((runs) => [...runs]),
    Option.getOrElse((): readonly string[] => []),
    Arr.flatMap(runTokens),
  );

export const tokenize = (text: string): readonly string[] => [
  ...latinTokens(text),
  ...japaneseTokens(text),
];
