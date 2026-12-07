# oneshot-prompts

指示の細かさ（4 段階）と用途から選べるワンショットプロンプトの置き場と、モデル別の隔離実行結果を収めたプラグインである。`/plugin install oneshot-prompts@masseater` で導入し、`/oneshot-prompts:search ECサイト` で探して ID を添え、「このプロンプトを流して」と頼めば試せる。

## スキル

<!-- skills:generated -->

| 呼び出し                                              | 使う場面                                                                 | 本体のスキル |
| ----------------------------------------------------- | ------------------------------------------------------------------------ | ------------ |
| `/oneshot-prompts:run-prompt <id> [モデル]`           | 置き場のプロンプトを選んだモデルで Agent SDK に 1 回流して結果を見る。   |              |
| `/oneshot-prompts:search [--level 1-4] [keywords...]` | ワンショットプロンプトの置き場から用途に合うプロンプトを探して提示する。 |              |

<!-- /skills:generated -->

## 収録済みの実行結果（`results/`）

`results/<ID>/` には 5 モデルに流した結果を収録している。対象は `haiku` や `sonnet`、`opus`、`fable`、`mythos`（`claude-mythos-5-2`）である。環境から隔離した `claude -p` を effort `medium`、権限モード `bypassPermissions` で実行した。実行環境の要素が混ざった結果は収録しない。
