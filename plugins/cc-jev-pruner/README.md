# cc-jev-pruner

Claude のコンテキストを小さく保つプラグインである。OpenRouter の判定モデルが、もう要らないツール呼び出しを落として圧縮し、長い Bash の出力を要る部分だけに縮める。振る舞いを自然文で聞くとその実装を探す `jevgrep` MCP サーバーも入る。

## 入れ方

```sh
claude plugin marketplace add masseater/skills
claude plugin install cc-jev-pruner@masseater --config openrouter_api_key=YOUR_OPENROUTER_API_KEY
```

フックは Bun で動くので、`PATH` に Bun が要る。圧縮と Bash 出力の縮小には、環境変数か `settings.json` の `env` に `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1` が要る。

## スキル

<!-- skills:generated -->

| 呼び出し                 | 使う場面                                                                       | 本体のスキル |
| ------------------------ | ------------------------------------------------------------------------------ | ------------ |
| `/cc-jev-pruner:jevgrep` | リポジトリの中で、ある振る舞いがどこで・どう・なぜ動くのかを調べるときに使う。 |              |

<!-- /skills:generated -->
