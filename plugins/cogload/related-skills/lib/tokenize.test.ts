import { describe, expect, it } from "vite-plus/test";

import { tokenize } from "./tokenize.ts";

describe("tokenize", () => {
  it("splits latin words, camel case and paths, dropping stopwords", () => {
    expect(tokenize("drizzle.config.ts useEffect for the PR")).toStrictEqual([
      "drizzle",
      "config",
      "effect",
      "pr",
    ]);
  });

  it("turns japanese runs into bigrams without hiragana-only pairs", () => {
    expect(tokenize("テストをする")).toStrictEqual(["テス", "スト", "トを"]);
  });

  it("drops the word skill, which every skill contains", () => {
    expect(tokenize("スキル skill を探す")).toStrictEqual(["を探", "探す"]);
  });

  it("keeps a lone kanji and drops a lone hiragana", () => {
    expect(tokenize("曲 を")).toStrictEqual(["曲"]);
  });
});
