# oneshot-prompts

指示の細かさ（4 段階）と用途から選べるワンショットプロンプトの置き場と、モデル別の隔離実行結果を収めたプラグインである。`/plugin install oneshot-prompts@masseater` で導入し、`/oneshot-prompts:search ECサイト` で探し、id を添えて「このプロンプトを流して」と頼めば試せる。

## プロンプトの 4 段階

`prompts/` 配下は、方針をどこまで指定するかで 4 つのディレクトリに分けてある。

| ディレクトリ       | 段階の位置づけ                   |
| ------------------ | -------------------------------- |
| `l1-hands-off`     | 方針を示さない丸投げ             |
| `l2-rough-idea`    | 欲しいものの大まかなイメージのみ |
| `l3-clear-brief`   | 分野・こだわり・完成度を指定     |
| `l4-detailed-spec` | UI や細部の仕様まで指定          |

## スキル

<!-- skills:generated -->

| 呼び出し                                              | 使う場面                                                                   | 本体のスキル |
| ----------------------------------------------------- | -------------------------------------------------------------------------- | ------------ |
| `/oneshot-prompts:run-prompt <id> [モデル]`           | 置き場のプロンプトを、選んだモデルで claude -p に 1 回流して結果を見る。   |              |
| `/oneshot-prompts:search [--level 1-4] [keywords...]` | ワンショットプロンプトの置き場から、用途に合うプロンプトを探して提示する。 |              |

<!-- /skills:generated -->

## 収録済みの実行結果（`results/`）

`results/<ID>/` には、5 モデルに流した結果を置いてある。モデルは `haiku`・`sonnet`・`opus`・`fable`・`mythos`（`claude-mythos-5-2`）で、隔離した `claude -p` を effort `medium`・権限モード `bypassPermissions` で使った。実行環境の要素が混ざった非隔離の結果は収録しない。
