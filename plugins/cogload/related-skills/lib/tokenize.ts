import { Array as Arr, Option, String as Str, pipe } from "effect";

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

const JAPANESE_STOPWORDS = new Set(["スキ", "キル"]);

const JAPANESE = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}ー]+/gu;
const HIRAGANA_ONLY = /^[\p{Script=Hiragana}ー]+$/u;
const CAMEL = /(?<lower>[a-z0-9])(?<upper>[A-Z])/gu;
const NOT_WORD = /[^a-z0-9]+/u;
const SHORTEST_WORD = 2;
const PAIR = 2;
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
