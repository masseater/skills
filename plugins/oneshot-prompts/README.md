# oneshot-prompts

指示の細かさ（4 段階）と用途から選べるワンショットプロンプトの置き場と、モデル別の隔離実行結果を収めたプラグインである。`/plugin install oneshot-prompts@masseater` で導入し、`/oneshot-prompts:search ECサイト` で探して `/oneshot-prompts:do-execute <id>` で試せる。

## プロンプトの 4 段階

`prompts/` 配下は、方針をどこまで指定するかで 4 つのディレクトリに分けてある。

| ディレクトリ | 段階の位置づけ |
| --- | --- |
| `l1-hands-off` | 方針を示さない丸投げ |
| `l2-rough-idea` | 欲しいものの大まかなイメージのみ |
| `l3-clear-brief` | 分野・こだわり・完成度を指定 |
| `l4-detailed-spec` | UI や細部の仕様まで指定 |

## スキル

<!-- skills:generated -->
| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/oneshot-prompts:do-execute <id> [モデル]` | 置き場のプロンプトを、選んだモデルで 1 回流して結果を見る。 | `oneshot-prompts:run-prompt` |
| `/oneshot-prompts:run-prompt <id> [モデル]` | 置き場のプロンプトを、選んだモデルで claude -p に 1 回流して結果を見る。 |  |
| `/oneshot-prompts:search [--level 1-4] [keywords...]` | ワンショットプロンプトの置き場から、用途に合うプロンプトを探して提示する。 |  |
<!-- /skills:generated -->

## 収録済みの実行結果（`results/`）

`results/<ID>/` には、隔離した `claude -p`（effort `medium`・権限モード `bypassPermissions`）で `haiku`・`sonnet`・`opus`・`fable`・`mythos`（`claude-mythos-5-2`）の 5 モデルに流した結果を置いてある。実行環境の要素が混ざった非隔離の結果は収録しない。

| ファイル | 中身 |
| --- | --- |
| `meta.json` | 実行条件と、モデルごとの実モデル ID・開始時刻・所要秒数 |
| `<モデル>.json` | `files` に生成パスをキー、無修正の中身を文字列として格納したもの（確認用に後から手を入れたファイルは含めない） |

生成物を生ファイルや zip ではなく JSON 文字列で持つのは、コメント禁止やレガシー Web 検出などのリポジトリ検査がモデル出力に反応するのを防ぎ（無視リストで黙らせない方針のため）、かつ claude.ai の zip 同期制限も避けるためである。
