---
description: 文章で書く lint ルールを oxlint-plugin-decision で定義するときに読む。
---

# oxlint-plugin-decision

- 文章で書く lint ルールは `decision-rules.ts` に `defineDecisionRule` で定義し、`vite.config.ts` で有効にする。判定結果は `node_modules/.cache/oxlint-plugin-decision` にキャッシュされる。
- 持ち主の指示なしに、ルールが使うモデルを変えないこと。
- 確信を持てるものだけを違反として報告する。取りこぼしは許容し、拾うために閾値を下げないこと。
