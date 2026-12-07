# cc-jev-pruner

Claude のコンテキストを小さく保つプラグインである。OpenRouter の判定モデルが不要になったツール呼び出しを落として履歴を圧縮し、長い Bash 出力を必要な箇所だけに絞る。振る舞いを自然文で尋ねると実装箇所を探す `jevgrep` MCP サーバーも含む。

## 入れ方

```sh
claude plugin marketplace add masseater/skills
claude plugin install cc-jev-pruner@masseater --config openrouter_api_key=YOUR_OPENROUTER_API_KEY
```

圧縮と Bash 出力の縮小には、環境変数か `settings.json` の `env` に `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1` を設定する。

## スキル

<!-- skills:generated -->

| 呼び出し                 | 使う場面                                                                 | 本体のスキル |
| ------------------------ | ------------------------------------------------------------------------ | ------------ |
| `/cc-jev-pruner:jevgrep` | リポジトリ内で特定の振る舞いがどこでどのように動くかを調べるときに使う。 |              |

<!-- /skills:generated -->
