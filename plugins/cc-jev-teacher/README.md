# cc-jev-teacher

このプラグインは、Claude が仕事を途中で止めずに終えるよう見張る。OpenRouter の判定モデルが、危ないツール呼び出し、書いた文書、最終報告を採点する。足りないときはフックが止めて直すべき点を伝えるので、報告が届く前に Claude が直す。

## 入れ方

```sh
claude plugin marketplace add masseater/skills
claude plugin install cc-jev-teacher@masseater --config openrouter_api_key=YOUR_OPENROUTER_API_KEY
```

## スキル

<!-- skills:generated -->

| 呼び出し                              | 使う場面                                                                                                                                                | 本体のスキル |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/cc-jev-teacher:dead-cliche-writing` | AI特有の日本語クリシェを検出し、意味を保ったまま論文調の平易な文章に書き直す。                                                                          |              |
| `/cc-jev-teacher:domain-naming`       | クラス・関数・型・モジュールに、仕組み（処理・保存・変換・通信）ではなく業務で表すものの名前を付ける。                                                  |              |
| `/cc-jev-teacher:dont-it-yourself`    | 新しい処理・ヘルパー・ツールを書き始める前に使う。                                                                                                      |              |
| `/cc-jev-teacher:measure-everything`  | エラー処理（catch、fallback、既定値、リトライ、タイムアウト）を書いたり直したりするとき、ログを調べて数字や原因を報告するとき、「直った」と言う前に使う |              |

<!-- /skills:generated -->
