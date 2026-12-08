# mstyle-principles

masseater の原則を収めたプラグインである。`/plugin install mstyle-principles@masseater` で導入する。mstyle はこのプラグインが有効でないと作業を止めるため、両方あわせて入れる。

どのリポジトリでも、Claude がファイルを読んだり書き換えたりする前に、対象ディレクトリに適用される `PRINCIPLE.md` を読ませる。原則（`principle-` で始まるスキルと `PRINCIPLE.md`）を変更できるのは、持ち主が `/do-principle enable` で始めたセッションに限られる。

## スキル

<!-- skills:generated -->

| 呼び出し                                                                                          | 使う場面                                                                                                         | 本体のスキル    |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------- |
| `/mstyle-principles:do-principle enable \| disable \| [足したい・直したい原則の考え]`             | 原則を持ち主と壁打ちしながら足す・直す・消す。                                                                   | `mstyle:mstyle` |
| `/mstyle-principles:principle-build-only-for-owner`                                               | 後方互換や第三者向けの汎用化を入れたくなったときに読む。                                                         |                 |
| `/mstyle-principles:principle-debug-like-a-human`                                                 | ログインや Access の背後を確かめられないと止まりそうになったときに読む。                                         |                 |
| `/mstyle-principles:principle-define-principle`                                                   | 何かを原則として足したり、原則をまとめ直したりしたくなったときに読む。                                           |                 |
| `/mstyle-principles:principle-do-everything-at-once`                                              | 作業を小分けにしたり、上限を置いたりしたくなったときに読む。                                                     |                 |
| `/mstyle-principles:principle-estimate-worst-case`                                                | 計測した値から量や費用を見積もりたくなったときに読む。                                                           |                 |
| `/mstyle-principles:principle-find-before-build`                                                  | 新しい処理・ヘルパー・ラッパー・ツール・クライアントを書きたくなったときに読む。                                 |                 |
| `/mstyle-principles:principle-fix-root-cause`                                                     | 検査を黙らせたり、壊れたものを回避や巻き戻しで済ませたりしたくなったときに読む。                                 |                 |
| `/mstyle-principles:principle-grant-minimum-permissions`                                          | 既存の資格情報を使い回したり、必要な範囲より広い権限を与えたりしたくなったときに読む。                           |                 |
| `/mstyle-principles:principle-handle-effect-code`                                                 | 素の TypeScript の書き方だけを想定して仕組みを作りたくなったときに読む。                                         |                 |
| `/mstyle-principles:principle-knowledge-placement [学んだこと、整理の指示、または移行するストア]` | 学んだことや持ち主の決定を、手近なメモリやファイルに書き留めたくなったときに読む。                               |                 |
| `/mstyle-principles:principle-make-reproducible`                                                  | 手作業や注意書きで済ませたり、独自の検査コマンドを作ったり、機械判定を諦めてモデル任せにしたくなったときに読む。 |                 |
| `/mstyle-principles:principle-measure [測定すべきもの、答えるべき問い、あるいは振り返るべきPR]`   | 推測で決めたくなったときに読む。                                                                                 |                 |
| `/mstyle-principles:principle-naming`                                                             | プロダクトや概念に新しい名前を付けたくなったときに読む。                                                         |                 |
| `/mstyle-principles:principle-one-place`                                                          | 同じものを 2 か所目に置きたくなったときに読む。                                                                  |                 |
| `/mstyle-principles:principle-proceed-without-asking`                                             | 持ち主に確認を取りたくなったときに読む。                                                                         |                 |
| `/mstyle-principles:principle-read-structure-not-pattern`                                         | 正規表現や生文字列のパターンで一致・抽出・置換を書きたくなったときに読む。                                       |                 |
| `/mstyle-principles:principle-remove-unused-mechanism`                                            | 規則・検査・定期タスク・フック・例外を足したくなったときに読む。                                                 |                 |
| `/mstyle-principles:principle-split-on-facts`                                                     | 何かを分けたくなったときに読む。                                                                                 |                 |
| `/mstyle-principles:principle-write-natural-japanese`                                             | 英語の構文をそのまま訳したり、短い文を接続語でつないだり、資料を見出しで水増ししたりしたくなったときに読む。     |                 |
| `/mstyle-principles:principle-write-no-comments`                                                  | コードにコメントを書きたくなったときに読む。                                                                     |                 |
| `/mstyle-principles:principle-write-only-unknowns`                                                | 推測した理由や、調べれば分かることを書き足したくなったときに読む。                                               |                 |

<!-- /skills:generated -->
