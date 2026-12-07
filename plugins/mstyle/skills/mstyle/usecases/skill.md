---
description: スキルを書く、直す、減らすときに読む。
metadata:
  keywords: スキル, SKILL.md, description, プラグイン, 書き直し
---

# スキルを書く、直す、減らす

## 基づく原則

- <skill:mstyle-principles#principle-write-only-unknowns>
- <skill:mstyle-principles#principle-one-place>

## 手順

そのままタスクの一覧に写す。

1. 置き場所を決める。全作業に効く方針は原則（持ち主だけが変える）、作業の手順は `mstyle` の playbook、手段の一覧や環境の事実は `references/`、1 つのドメインの基準はそのドメインのスキルに置く。
2. [スキルの書き方](../references/skill-authoring/references/writing-skills.md) を読む。新しく作るなら [作る手順](../references/skill-authoring/usecases/create.md)、指摘を受けて直すなら [直す手順](../references/skill-authoring/usecases/revise.md)、肥大したものは [減らす手順](../references/skill-authoring/usecases/diet.md) に従う。
3. 持ち主の判断と、そこから導けることだけを書く。理由を推測で書かない。
4. `vp exec skills-ref validate` と `vp exec msch` を通し、PR を出して main へ入れる。

## 返事

変えたスキルと、変えた判断を伝える。
