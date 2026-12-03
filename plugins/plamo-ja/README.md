# plamo-ja

Claude に英語で考えさせ、ローカルの [PLaMo 3 Translate](https://huggingface.co/pfnet/plamo-3-translate-0.8b-GGUF) で訳した日本語だけを画面に出すプラグインである。transcript と Claude のコンテキストは英語のまま保たれる。

Linux x64 と macOS arm64 では、セッション開始フックが固定バージョンの `llama-server` とモデルを自動で取得して起動する。それ以外の環境では自前の `llama-server` を起動して使う。インストールは `/plugin install plamo-ja@masseater` で行う。有効にするには `/plamo-ja:do-display` を、無効にするには `/plamo-ja:do-display off` を打つ（詳細は [display-mode](skills/display-mode/SKILL.md) を参照）。

着想は kat0h の [X のポスト](https://x.com/kat0h/status/2118175639262175376)と [gist の plamo-ja-v2 skill](https://gist.github.com/kat0h/61951d19c606374aa1dd901b0303cc6c)（2026-11-05）に基づき、ライセンス表記がないためコードは一から書き直した。モデルは同梱せずフックが Hugging Face から取得するため、利用は [PLaMo Community License](https://plamo.preferredai.jp/info/plamo-community-license-ja) に従う。

## スキル

<!-- skills:generated -->

| 呼び出し                                             | 使う場面                                                        | 本体のスキル            |
| ---------------------------------------------------- | --------------------------------------------------------------- | ----------------------- |
| `/plamo-ja:display-mode [on\|off\|reset\|status]`    | 日本語表示モードを切り替える。                                  |                         |
| `/plamo-ja:do-display [on\|off\|reset\|status]`      | 日本語表示モードを切り替える。                                  | `plamo-ja:display-mode` |
| `/plamo-ja:translate <input.md> [--out <output.md>]` | 英語で書いた文書をローカルの PLaMo 3 Translate で日本語に訳す。 |                         |

<!-- /skills:generated -->
