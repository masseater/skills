---
name: mstyle
description: masseater のリポジトリで作業を始めるときに最初に読む入口。
argument-hint: "[作業の内容]"
metadata:
  role: index
  derived-from: >-
    https://github.com/cursor/plugins/blob/bebaffe14f8f442b98e9c409e960aedad59b5fc8/pstack/skills/poteto-mode/playbooks/authoring-a-skill.md
    https://github.com/nicobailon/skill-diet/tree/5f41df1220eb5759c413390206f1b9e6c63be754
---

# mstyle

masseater は自分用の開発に特化し、ベンダーロックインを受け入れた思考をすること。

masseater が「これが欲しい」と言うだけで、手作業なしに作られて動く状態を保つ。作業や比較に入る前に次も読むこと。

- [`tech-stack`](references/tech-stack.md)。技術スタックの完成形と、自作・借用の境目
- [`repositories`](references/repositories.md)。公開リポジトリの役割と、何をどこに置くか
- [`now`](references/now.md)。選択肢を比べるときに踏まえる現在の関心（最新エントリのみ有効な文脈であり、規則ではない）

## 原則

判断に迷ったときに立ち返る原則は、mstyle-principles プラグインの `principle-` で始まるスキルに 1 つずつある。各スキルの description が効く場面を示すので、作業に合うものを読む。原則は持ち主の理由と方針だけを持ち、手順と手段はこのスキルの playbook と methods にある。原則に反する動きを AI がなぜ取りがちかは [`ai-habits`](references/ai-habits.md) にある。

原則は持ち主の思想であり、持ち主だけが変える。AI は原則を足さず、直さず、消さない。作業中に原則と食い違う事実に気づいたら、`record-lesson` に従って `lessons-` で始まるスキルに記録して作業を続ける。経緯、落とし穴、手順、手段の一覧は AI が書き、そのまま main に入れる。

## 作業の種類と playbook

作業を始めたら、種類に合う playbook を読み、その手順をそのままタスクの一覧に写して進める。playbook はどの原則に基づくかを名指しするので、その原則も読む。合う playbook が無い作業は、近い playbook で進め、終わったら新しい playbook を書く。

| 作業                           | playbook                                      |
| ------------------------------ | --------------------------------------------- |
| 調べて答える                   | [調べて答える](usecases/investigate.md)       |
| バグを直す                     | [バグを直す](usecases/fix-bug.md)             |
| 計測する、性能や費用を改善する | [計測する](usecases/measure.md)               |
| 機能、画面、アプリを作る       | [作る](usecases/build-feature.md)             |
| 新しいライブラリや手段を入れる | [入れる](usecases/integrate.md)               |
| やらかしや手作業を仕組みにする | [仕組みにする](usecases/mechanize.md)         |
| 減らす、まとめる               | [減らす](usecases/simplify.md)                |
| 依存を更新する                 | [依存の更新](usecases/update-dependencies.md) |
| 赤い main を直す               | [赤い main](usecases/red-main.md)             |
| 変更を main へ入れる           | [main へ入れる](usecases/land-pr.md)          |
| npm に公開する、書き込む       | [npm](usecases/npm.md)                        |
| 点検する、監査する             | [点検](usecases/audit.md)                     |
| 上流に報告する、上流から逸れる | [上流](usecases/upstream.md)                  |
| スキルを書く、直す、減らす     | [スキル](usecases/skill.md)                   |
| 原則に関わる                   | [原則](usecases/principle.md)                 |
| 学んだことや決定を残す         | [残す](usecases/record-knowledge.md)          |
| 持ち主に報告する、確かめる     | [報告](usecases/report.md)                    |

文章、画面の部品、音楽、スレッドや定期タスクの運用は、description が合うドメインのスキルの手順に従う。
