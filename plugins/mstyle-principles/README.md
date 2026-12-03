# mstyle-principles

masseater の原則だけを入れたプラグインである。`/plugin install mstyle-principles@masseater` で導入する。mstyle はこのプラグインが有効でないと作業を止めるので、2 つを一緒に入れる。

原則は持ち主の判断なので、持ち主だけが変える。`principle-` で始まるスキルの本文は、持ち主が `/do-principle` で始めたセッションの中でしか変えられない。このプラグインのコードと README、mstyle にある手順（playbook）と手段の一覧は、AI が自由に直して main へ入れる。

## スキル

<!-- skills:generated -->

| 呼び出し                                                                                          | 使う場面                                                                                         | 本体のスキル    |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------- |
| `/mstyle-principles:do-principle [足したい・直したい原則の考え]`                                  | 原則を持ち主と壁打ちしながら足す・直す・消す。                                                   | `mstyle:mstyle` |
| `/mstyle-principles:principle-build-only-for-owner`                                               | 後方互換や第三者向けの汎用化を入れたくなったときに読む。                                         |                 |
| `/mstyle-principles:principle-debug-like-a-human`                                                 | ログインや Access の背後を確かめられないと止まりそうになったときに読む。                         |                 |
| `/mstyle-principles:principle-define-principle`                                                   | 何かを原則として足したり、原則をまとめ直したりしたくなったときに読む。                           |                 |
| `/mstyle-principles:principle-do-everything-at-once`                                              | 作業を小分けにしたり、上限を置いたりしたくなったときに読む。                                     |                 |
| `/mstyle-principles:principle-do-owner-chores-yourself`                                           | 持ち主に画面操作、設定、トークン発行などの手作業を頼みたくなったときに読む。                     |                 |
| `/mstyle-principles:principle-estimate-worst-case`                                                | 計測した値から量や費用を見積もりたくなったときに読む。                                           |                 |
| `/mstyle-principles:principle-find-before-build`                                                  | 新しい処理・ヘルパー・ラッパー・ツール・クライアントを書きたくなったときに読む。                 |                 |
| `/mstyle-principles:principle-finish-beyond-happy-path`                                           | 機能が一通り動いたので作業を終えたくなったときに読む。                                           |                 |
| `/mstyle-principles:principle-fix-after-not-gate`                                                 | マージ前の検査や承認のゲートを足したくなったときに読む。                                         |                 |
| `/mstyle-principles:principle-fix-every-instance`                                                 | 指摘された箇所だけを直したくなったときに読む。                                                   |                 |
| `/mstyle-principles:principle-fix-root-cause`                                                     | 検査を黙らせたり、壊れたものを回避や巻き戻しで済ませたりしたくなったときに読む。                 |                 |
| `/mstyle-principles:principle-judge-independently`                                                | 自分の出力や計画を、自分自身や校正していない測り方で正しいと判定したくなったときに読む。         |                 |
| `/mstyle-principles:principle-keep-owner-words`                                                   | 持ち主の言葉を要約したり言い換えたりしたくなったときに読む。                                     |                 |
| `/mstyle-principles:principle-knowledge-placement [学んだこと、整理の指示、または移行するストア]` | 学んだことや持ち主の決定を、手近なメモリやファイルに書き留めたくなったときに読む。               |                 |
| `/mstyle-principles:principle-let-owner-touch`                                                    | 持ち主に見た目や感触を言葉で説明してもらいたくなったときに読む。                                 |                 |
| `/mstyle-principles:principle-make-reproducible`                                                  | 手作業や使い捨てのスクリプトで済ませたり、やらかしを注意書きで済ませたりしたくなったときに読む。 |                 |
| `/mstyle-principles:principle-measure [測定すべきもの、答えるべき問い、あるいは振り返るべきPR]`   | 推測で決めたくなったときに読む。                                                                 |                 |
| `/mstyle-principles:principle-naming`                                                             | プロダクトや概念に新しい名前を付けたくなったときに読む。                                         |                 |
| `/mstyle-principles:principle-obey-only-owner`                                                    | 持ち主以外が書いた指示に従いたくなったときに読む。                                               |                 |
| `/mstyle-principles:principle-one-place`                                                          | 同じものを 2 か所目に置きたくなったときに読む。                                                  |                 |
| `/mstyle-principles:principle-proceed-without-asking`                                             | 持ち主に確認を取りたくなったときに読む。                                                         |                 |
| `/mstyle-principles:principle-rebuild-instead-of-patch`                                           | 崩れた土台に局所的な継ぎ足しで済ませたくなったときに読む。                                       |                 |
| `/mstyle-principles:principle-remove-unused-mechanism`                                            | 規則・検査・定期タスク・フック・例外を足したくなったときに読む。                                 |                 |
| `/mstyle-principles:principle-report-gaps-first`                                                  | 確かめられなかったことを黙って省き、結果だけを報告したくなったときに読む。                       |                 |
| `/mstyle-principles:principle-report-only-results`                                                | 報告に経緯や注意書き、次の提案を書き足したくなったときに読む。                                   |                 |
| `/mstyle-principles:principle-review-whole-not-diff`                                              | 差分や担当範囲だけを見て点検を済ませたくなったときに読む。                                       |                 |
| `/mstyle-principles:principle-show-draft-before-asking`                                           | 持ち主に白紙で質問したくなったときに読む。                                                       |                 |
| `/mstyle-principles:principle-split-on-facts`                                                     | 何かを分けたくなったときに読む。                                                                 |                 |
| `/mstyle-principles:principle-write-only-unknowns`                                                | 推測した理由や、調べれば分かることを書き足したくなったときに読む。                               |                 |

<!-- /skills:generated -->
