# cogload

Claude Code の持ち主が読む量、覚えておく量、手で打つ量を減らすプラグインである。報告や資料の組み立て方を定める [cognitive-load](skills/cognitive-load/SKILL.md) や、Markdown から複数ページ資料を生成する [gitbook-pages](skills/gitbook-pages/SKILL.md) などのスキルとフックを同梱する。

ターン中は全文をそのまま流し、ターン終了時に作業報告を「開始状態・完了状態・確認事項」だけの表示へ描き直す（確認事項は入力欄の直上にも出し、省いた行は「全文」ボタンから開ける。Claude 側の記録には元の全文が残る）。また UI や HTML 資料を編集する前には対応スキルの読み込みを必須化し、Artifact 公開ターンの終わりには `stop-describing-ui` による説明的な文言の手直しと再公開を求め、Web ページを参照したターンの終わりには公式の一次情報に基づいているかを判定モデルで検査する。

![cogload が Claude Code の 1 ターンのどこで何をするか](skills/infographic/examples/schematic.svg)

## 使い方

`/plugin install cogload@masseater` でインストールし、`/config` で AI Gateway 経由の判定モデル（Cloudflare Workers AI の Clef Flash）用に次の 3 項目を設定する。

| 項目                    | 値                                                                                |
| ----------------------- | --------------------------------------------------------------------------------- |
| `cloudflare_account_id` | Cloudflare のアカウント ID                                                        |
| `cloudflare_api_token`  | Workers AI Read と AI Gateway Run の権限を持つ API トークン（安全な保存先に入る） |
| `cloudflare_ai_gateway` | 使う AI Gateway の名前。既定は `default`                                          |

環境変数 `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_AI_GATEWAY`（未設定時は `CF_PERSONAL_ACCOUNT_ID`、`CF_PERSONAL_API_TOKEN`）でも渡せる（両方ある場合は `/config` が優先）。未設定時、呼び出し失敗時、報告と断定できない場合は元の文章がそのまま表示される。

## 見本

### スライド

[gitbook-slides](skills/gitbook-slides/SKILL.md) で組み立てたデッキの見本（[basic](skills/gitbook-slides/examples/basic/)：表紙、表、図、スピーカーノート）の全スライド一覧を次に示す。

![basic の全スライド](skills/gitbook-slides/examples/basic/preview.png)

### インフォグラフィック

[infographic](skills/infographic/SKILL.md) で扱う 4 系統の見本と、要素の種類ごとの色・形の対応を次に示す。型の選び方は [catalog.md](skills/infographic/references/catalog.md)、色と形の仕様は [palette.md](skills/infographic/references/palette.md)、図と文字の切り分けは [figure-or-text.md](skills/infographic/references/figure-or-text.md) にある。

| 系統                     | 見本                                                                             |
| ------------------------ | -------------------------------------------------------------------------------- |
| アイソタイプ             | ![プラグインごとのスキル数](skills/infographic/examples/isotype.svg)             |
| 模式図                   | ![cogload の 1 ターン](skills/infographic/examples/schematic.svg)                |
| 注記付きの図解           | ![GitBook 風のページの各部](skills/infographic/examples/annotated.svg)           |
| エディトリアルのデータ図 | ![サーバー数ごとの書き込み費用](skills/infographic/examples/editorial-chart.svg) |

![要素の種類ごとの色と形](skills/infographic/examples/palette.svg)

## スキル

持ち主が直接呼び出す入口は `do-` で始まるスキルに分離してある（`disable-model-invocation: true` のため文脈から勝手に選ばれず、依頼文だけを置いて手段は本体のスキルに委ねる）。

<!-- skills:generated -->

| 呼び出し                                            | 使う場面                                                                                           | 本体のスキル            |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------- |
| `/cogload:cognitive-load`                           | 持ち主に向けて報告、確認、説明を書く前に読む。                                                     |                         |
| `/cogload:do-docs-site [資料の主題や元の Markdown]` | Markdown の資料をサイドバーの項目ごとに別ページへ分けた GitBook 風の HTML にして Artifact で渡す。 | `cogload:gitbook-pages` |
| `/cogload:do-figure [図にしたい内容]`               | 説明に使う図を主役中心の 1 つの場面として描き、PNG に書き出す。                                    | `cogload:infographic`   |
| `/cogload:do-slides [スライドの主題と聞き手]`       | スライドを作る。                                                                                   | `cogload:slide-content` |
| `/cogload:gitbook-pages`                            | Markdown で書いた資料を GitBook 風の複数ページの HTML に変換し、Artifact で公開する。              |                         |
| `/cogload:gitbook-slides`                           | スライドを 1 枚 1 ページの GitBook 風単一 HTML に組み立て、Artifact と PDF で渡す。                |                         |
| `/cogload:infographic`                              | 説明に使う図を主役中心の 1 つの場面として HTML とインライン SVG で描き、PNG に書き出す。           |                         |
| `/cogload:slide-content`                            | スライドの構成、各スライドの中身、スピーカーノートを聞き手の問いに答える順で書く。                 |                         |
| `/cogload:work-proposal-deck`                       | 業務の提案、見積もり、契約条件をすり合わせる資料を作る。                                           |                         |

<!-- /skills:generated -->
