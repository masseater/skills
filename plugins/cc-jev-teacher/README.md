# cc-jev-teacher

Claude が作業を途中で投げ出さず最後まで仕上げるよう監督するプラグインである。OpenRouter の判定モデルが危険なツール呼び出し、作成した文書、最終報告を採点し、基準に届かなければフックが止めて修正点を差し戻すため、利用者に報告が届く前に Claude 自身が手直しする。

## 入れ方

```sh
claude plugin marketplace add masseater/skills
claude plugin install cc-jev-teacher@masseater --config openrouter_api_key=YOUR_OPENROUTER_API_KEY
```

## スキル

<!-- skills:generated -->

| 呼び出し                              | 使う場面                                                                                                 | 本体のスキル |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------ |
| `/cc-jev-teacher:dead-cliche-writing` | AI 特有の日本語クリシェを検出し、意味を保ったまま論文調の平易な文章に書き直す。                          |              |
| `/cc-jev-teacher:domain-naming`       | クラス、関数、型、モジュールに、仕組み（処理、保存、変換、通信）ではなく業務上の概念を表す名前を付ける。 |              |

<!-- /skills:generated -->
