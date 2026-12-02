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

function latinTokens(text: string): string[] {
  return text
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

function japaneseTokens(text: string): string[] {
  const tokens: string[] = [];
  for (const [run] of text.matchAll(JAPANESE)) {
    const chars = [...run];
    if (chars.length === 1) {
      if (!HIRAGANA_ONLY.test(run)) {tokens.push(run);}
      continue;
    }
    for (let index = 0; index + 1 < chars.length; index += 1) {
      const bigram = `${chars[index]}${chars[index + 1]}`;
      if (!HIRAGANA_ONLY.test(bigram) && !JAPANESE_STOPWORDS.has(bigram)) {tokens.push(bigram);}
    }
  }
  return tokens;
}

export function tokenize(text: string): string[] {
  return [...latinTokens(text), ...japaneseTokens(text)];
}
