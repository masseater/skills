---
description: 依存のバージョンを上げるとき、Renovate の PR を扱うときに読む。
metadata:
  keywords: 依存, 更新, アップデート, Renovate, バージョン, upgrade
---

# 依存を更新する

## 前提

- <skill:mstyle-principles#principle-fix-root-cause>
- <skill:mstyle-principles#principle-do-everything-at-once>
- <skill:mstyle-principles#principle-find-before-build>

## 手順

そのままタスクの一覧に写す。

1. [依存更新の手順](../references/take-over-dependency-prs.md) に従い、更新 PR と放置された PR を引き継ぐ。
2. バージョンは下げない。壊れたら上げたまま直す。
3. 上げた版のリリースノートを読み、新しい機能で書き直せる箇所をすべて書き直す。
4. msch を上げて検査が増えたら、[catalog への移し替え](../references/move-versions-to-catalog.md) を同じ PR で行う。
5. 上流からの逸脱（overrides・パッチ）は、`# exit:` の条件を満たしたものを外す。
6. `vp run verify` を通し、main へ入れる。audit が落ちたら [`vulnerabilities`](../references/vulnerabilities.md) に従う。

## 返事

上げたものと書き直した箇所を伝え、外した逸脱を添える。
