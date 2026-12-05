# lessons

作業中に AI が見つけた落とし穴と経緯を、AI 自身が書き溜めるプラグインである。`/plugin install lessons@masseater` で導入する。

落とし穴は持ち主の決定ではなく AI が観測した事実なので、AI が書いて、持ち主のレビューを待たずに main へ入れる。原則（mstyle-principles の `principle-` で始まるスキル）は、持ち主が `/do-principle enable` で書けるようにしたセッションで持ち主と AI が一緒に書くときだけ変える。落とし穴が原則と食い違うときは、原則を変えずにここへ書く。

## スキル

<!-- skills:generated -->

| 呼び出し                        | 使う場面                                                                                                                                                                                                                     | 本体のスキル |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/lessons:lessons-git`          | masseater のリポジトリで push するとき、push 済みのブランチを reset・amend・rebase で書き直すとき、リモートのブランチを消すとき、pre-push が「Push again」で止まったときに読む。                                             |              |
| `/lessons:lessons-github`       | GitHub の PR をマージするとき、gh api で PR を操作するとき、クラウドセッションの自動判定で GitHub の操作が止められたときに読む。                                                                                             |              |
| `/lessons:lessons-plugin-hooks` | このマーケットプレイスのプラグインの PreToolUse フックに Bash やファイル操作を拒まれたとき、拒まれないように読み取りのコマンドを書くとき、ガードのフックを書くとき、フックが依存の import で落ちたときに読む。               |              |
| `/lessons:lessons-pnpm`         | pnpm-workspace.yaml の cargo や configDependencies を設定するとき、Cargo のパス依存を node_modules の中へ向けるとき、npm パッケージに同梱した Rust の crate を使うとき、新しいリポジトリで初めて vp install するときに読む。 |              |
| `/lessons:lessons-renovate`     | Renovate の preset を書くとき、renovate.json の extends に preset を足すとき、gitIgnoredAuthors などの配列の設定を preset とリポジトリの両方に書くときに読む。                                                               |              |
| `/lessons:record-lesson`        | 作業中に落とし穴を踏んだとき、ツールやサービスが想定と違う動きをして時間を失ったとき、同じ失敗をもう一度しかけたとき、判断の経緯を次のセッションに残したいとき、原則と食い違う事例に出会ったときに使う。                     |              |

<!-- /skills:generated -->
