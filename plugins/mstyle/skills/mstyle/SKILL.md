---
name: mstyle
description: masseater のリポジトリで作業を始めるときに最初に読む入口。
argument-hint: "[作業の内容]"
---

# mstyle

masseater の開発はすべて自分専用であり、ベンダーロックインを受け入れる前提で設計・判断する。

masseater が「これが欲しい」と言うだけで、手作業なしで作られて動く状態を保つ。作業や比較を始める前に次の 3 つも読む。

- [`tech-stack`](references/tech-stack.md)：技術スタックの完成形と自作・借用の境目
- [`repositories`](references/repositories.md)：公開リポジトリの役割と置き場所の分け方
- [`now`](references/now.md)：選択肢を比べるときに踏まえる現在の関心（最新エントリのみ有効な文脈であり、規則ではない）

## 原則

判断に迷ったとき立ち返る原則は、mstyle-principles プラグインの `principle-` で始まるスキルに 1 つずつまとめてある。各スキルの description に当てはまる場面が書いてあるので、作業に合うものを読む。原則には持ち主の理由、AI が陥りやすい動き、方針だけを書き、手順はこのスキルの usecases に、手段は references にまとめる。

原則は持ち主の思想であり、持ち主だけが変える。AI は原則を足さず、直さず、消さない。作業中に原則と食い違う事実に気づいたら、`record-lesson` に従って `lessons-` で始まるスキルに記録して作業を続ける。経緯やつまずいた失敗、手順、手段の一覧は AI が書き、そのまま main へ入れる。

## 進め方

作業を始めたら、内容に合うユースケースを読み、その手順をそのままタスク一覧に写して進める。各ユースケースの `## 前提` に挙げてある原則もあわせて読む。当てはまるユースケースがない作業は近いユースケースに沿って進め、完了後に新しいユースケースを足す。

持ち主への返事には、このセッションで実際に読み、判断を左右したユースケース名と原則名だけを挙げ、それぞれどの判断がどう変わったかを 1 行ずつ添える。

## ユースケース

| 作業                                     | ユースケース                                            |
| ---------------------------------------- | ------------------------------------------------------- |
| 調べて答える                             | [調べて答える](usecases/investigate.md)                 |
| バグを直す                               | [バグを直す](usecases/fix-bug.md)                       |
| 計測する、性能や費用を改善する           | [計測する](usecases/measure.md)                         |
| 計測が取れているか、適切かを確かめる     | [計測を確かめる](usecases/verify-measurement.md)        |
| プロンプトの改善を確かめる               | [プロンプトの改善を確かめる](usecases/verify-prompt.md) |
| 機能、画面、アプリを作る                 | [作る](usecases/build-feature.md)                       |
| 一致判定、抽出、パースを書く             | [一致・抽出を書く](usecases/match-input.md)             |
| 新しいライブラリや手段を入れる           | [入れる](usecases/integrate.md)                         |
| やらかしや手作業を仕組みにする           | [仕組みにする](usecases/mechanize.md)                   |
| Claude のフックや拡張を作る              | [拡張を作る](usecases/build-claude-extension.md)        |
| リポジトリを作る、切り出す               | [リポジトリを作る](usecases/create-repo.md)             |
| 減らす、まとめる                         | [減らす](usecases/simplify.md)                          |
| 依存を更新する                           | [依存の更新](usecases/update-dependencies.md)           |
| 赤い main を直す                         | [赤い main](usecases/red-main.md)                       |
| 変更を main へ入れる                     | [main へ入れる](usecases/land-pr.md)                    |
| npm に公開する、書き込む                 | [npm](usecases/npm.md)                                  |
| 点検する、監査する                       | [点検](usecases/audit.md)                               |
| 全リポジトリを毎日点検する（定期タスク） | [日次点検](usecases/daily-check.md)                     |
| 仕組み全体から減らせるものを探す         | [仕組みの簡素化](usecases/simplify-mechanisms.md)       |
| メモリを整理する                         | [メモリの移動](usecases/promote-memory.md)              |
| 上流に報告する、上流から逸れる           | [上流](usecases/upstream.md)                            |
| issue を立てる                           | [issue](usecases/issue.md)                              |
| 別のセッションへ投げるプロンプトを出す   | [引き渡す](usecases/handoff.md)                         |
| スキルを書く、直す、減らす               | [スキル](usecases/skill.md)                             |
| 原則に関わる                             | [原則](usecases/principle.md)                           |
| 学んだことや決定を残す                   | [残す](usecases/record-knowledge.md)                    |
| 持ち主に報告する、確かめる               | [報告](usecases/report.md)                              |

文章や画面部品、音楽、スレッド・定期タスクの運用、ホロン間の役割分担は、それぞれ該当するドメインのスキルを読んで手順に従う。

## 出典

- [cursor/plugins](https://github.com/cursor/plugins/blob/bebaffe14f8f442b98e9c409e960aedad59b5fc8/pstack/skills/poteto-mode/playbooks/authoring-a-skill.md)
- [nicobailon/skill-diet](https://github.com/nicobailon/skill-diet/tree/5f41df1220eb5759c413390206f1b9e6c63be754)
