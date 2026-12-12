---
description: スキルを書く、直す、減らすときに読む。
metadata:
  keywords: スキル, SKILL.md, description, プラグイン, 書き直し
---

# スキルを書く、直す、減らす

## 前提

- <skill:mstyle-principles#principle-write-only-unknowns>
- <skill:mstyle-principles#principle-one-place>
- <skill:mstyle-principles#principle-write-natural-japanese>

## 手順

1. [スキルの書き方](../references/writing-skills.md) を読み、置き場所を決める。新規作成は [作る手順](../references/create-skill.md)、指摘を受けた修正は [直す手順](../references/revise-skill.md)、肥大化したスキルの整理は [減らす手順](../references/diet-skills.md) に従う。
2. 持ち主の決定とそこから導ける内容だけを書き、背景の理由を推測で補わない。
3. `vp exec skills-ref validate` と `vp exec msch` を通し、PR を出して main へ入れる。

## 返事

変更したスキルと、それによって変わる判断を伝える。
