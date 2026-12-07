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
3. 更新先バージョンのリリースノートを読み、新機能で置き換えられる既存コードをすべて書き直す。
4. msch の更新で検査項目が増えたときは、[catalog への移し替え](../references/move-versions-to-catalog.md) も同じ PR に含める。
5. 上流からの一時的な逸脱（overrides・パッチ）のうち、`# exit:` の撤退条件を満たしたものを外す。
6. `vp run verify` を通し、main へ入れる。audit が落ちたら [`vulnerabilities`](../references/vulnerabilities.md) に従う。

## 返事

更新したパッケージと書き直した箇所を伝え、撤去した上流逸脱があれば添える。
