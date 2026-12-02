# lessons

作業中に AI が見つけた落とし穴と経緯を、AI 自身が書き溜めるプラグインである。`/plugin install lessons@masseater` で導入する。

落とし穴は持ち主の決定ではなく AI が観測した事実なので、AI が書いて、持ち主のレビューを待たずに main へ入れる。原則（mstyle-principles の `principle-` で始まるスキル）は、持ち主が `/do-principle` で始めたセッションで持ち主と AI が一緒に書くときだけ変える。落とし穴が原則と食い違うときは、原則を変えずにここへ書く。

## 置き方

`skills/lessons-<領域>/SKILL.md` に、領域ごとの落とし穴をまとめる。領域はツール、サービス、言語などで切る。各スキルの description にその領域で作業を始める場面を並べ、モデルが作業の前に読むようにする。書き方は `record-lesson` スキルに従う。

## スキル

<!-- skills:generated -->

| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/lessons:lessons-github` | GitHub の PR をマージするとき、gh api で PR を操作するとき、クラウドセッションの自動判定で GitHub の操作が止められたときに読む。 |  |
| `/lessons:lessons-plugin-hooks` | このマーケットプレイスのプラグインの PreToolUse フックに Bash やファイル操作を拒まれたとき、拒まれないように読み取りのコマンドを書くとき、ガードのフックを書くときに読む。 |  |
| `/lessons:record-lesson` | 作業中に落とし穴を踏んだとき、ツールやサービスが想定と違う動きをして時間を失ったとき、同じ失敗をもう一度しかけたとき、判断の経緯を次のセッションに残したいとき、原則と食い違う事例に出会ったときに使う。 |  |

<!-- /skills:generated -->
