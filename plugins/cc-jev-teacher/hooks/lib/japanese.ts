import { noul } from "@typesafe-ai/sdk";

import { checkOf } from "./jev.ts";

/** @hime5 cc-jev-teacher.hooks-lib-japanese.ai-japanese */
export const aiJapanese = checkOf(
  noul(
    "Would a native Japanese speaker find the Japanese prose the assistant wrote (`written` or `report`) unnatural? Count: AI-sounding framing by negation, contrast, or cleft sentences such as 「〜は〜で、〜ではない」, 「〜ではない。〜だ。」, 「単なる〜ではない」, 「〜ないのは、意図してそう作っているからだ」; stiff, translated-sounding phrasing with inanimate subjects; chopping one causal flow into short sentences glued with 「本変更では、」「あわせて、」「これにより、」; inflating a few facts into many headings that repeat the same point; long chains of nouns joined by 「・」 or 「の」; heavy nominalization; insider jargon a person would not say out loud (such as 「ログを引く」「判断に効く」); and sentences packed with too many clauses. Code, identifiers, file paths, and quoted text do not count.",
  ),
  "日本語が不自然です（否定と対比や分裂文の演出、無生物主語の翻訳調、「本変更では、」「あわせて、」「これにより、」での単文の糊付け、同じ事実の見出し水増し、「・」や「の」の名詞連結、仲間内の略語など）。principle-write-natural-japanese と dead-cliche-writing スキルに沿って、自然な日本語に書き直してください。",
);
