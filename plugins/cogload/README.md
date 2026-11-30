# cogload

Claude Code の持ち主が読む量、覚えておく量、手で打つ量を減らす。

- 作業報告を、ターンが終わった時点で開始状態、完了状態、確認事項だけの表示に描き直す。書いている途中は全文が流れる。確認事項は末尾に置き、入力欄の上にも出す。省いた行は「全文」ボタンで開ける。Claude 側の記録は元の文章のまま残る
- UI のファイルや HTML の資料を書く前に、対応するスキルを Claude に読ませる。読むまで編集を止める
- Artifact のページを公開したターンの終わりに、Claude に `stop-describing-ui` を読ませ、公開したページの説明的な文言を直して公開し直させる。直したあとのターンは止めない
- ターンの終わりに、そのターンで読んだ Web ページと答えに書いた URL を判定モデルに見せ、公式でないものに頼っていたら止めて、公式の出典で確かめ直させる。ユーザーが自分で貼った URL と判定に自信がないものは通す。1 ターンの判定は 1 回の呼び出しで、Web ページに触れていないターンは呼ばない
- 報告と資料の書き方を決める [cognitive-load](skills/cognitive-load/SKILL.md) と、Markdown から GitBook 風の複数ページ資料を作る [gitbook-pages](skills/gitbook-pages/SKILL.md) を同梱する

## 1 ターンの中で cogload がすること

![cogload が Claude Code の 1 ターンのどこで何をするか](skills/infographic/examples/schematic.svg)

## 使い方

`/plugin install cogload@masseater` でインストールする。

報告を短くする判定と出典の判定には、Cloudflare Workers AI の判定モデル Clef Flash を AI Gateway 経由で使う。インストールの後、`/config` で cogload の次の 3 つを設定する。

| 項目 | 値 |
| --- | --- |
| `cloudflare_account_id` | Cloudflare のアカウント ID |
| `cloudflare_api_token` | Workers AI Read と AI Gateway Run の権限を持つ API トークン（安全な保存先に入る） |
| `cloudflare_ai_gateway` | 使う AI Gateway の名前。既定は `default` |

`/config` の代わりに環境変数 `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_AI_GATEWAY` でも渡せる。アカウント ID とトークンは、無ければ `CF_PERSONAL_ACCOUNT_ID` と `CF_PERSONAL_API_TOKEN` も読む。Claude Code のクラウド環境では、環境の環境変数に入れる。`/config` の値が先に使われる。

設定がないとき、呼び出しに失敗したとき、判定モデルが報告だと言い切らなかったときは、報告を元の文章のまま表示する。判定モデルは行を選ぶだけで、文章は書き換えない。

読ませるスキルを増やすには、`hooks/skill-first.ts` の `RULES` に、ファイルパスの条件とスキル名の組を足す。

## 見本

### スライド

[gitbook-slides](skills/gitbook-slides/SKILL.md) で組み立てられるデッキの見本。画像は全スライドを並べたもの。

| デッキ | 中身 |
| --- | --- |
| [basic](skills/gitbook-slides/examples/basic/) | 表紙、表、図のスライドと、スピーカーノートの書き方 |

![basic の全スライド](skills/gitbook-slides/examples/basic/preview.png)

### インフォグラフィック

[infographic](skills/infographic/SKILL.md) の描き方の系統ごとの見本。

| 系統 | 見本 |
| --- | --- |
| アイソタイプ | ![プラグインごとのスキル数](skills/infographic/examples/isotype.svg) |
| 模式図 | ![cogload の 1 ターン](skills/infographic/examples/schematic.svg) |
| 注記付きの図解 | ![GitBook 風のページの各部](skills/infographic/examples/annotated.svg) |
| エディトリアルのデータ図 | ![サーバー数ごとの書き込み費用](skills/infographic/examples/editorial-chart.svg) |

要素は、種類ごとの色と形で描き分ける。

![要素の種類ごとの色と形](skills/infographic/examples/palette.svg)

見せたいことから図の型を選ぶカタログと、型ごとの見本は [catalog.md](skills/infographic/references/catalog.md) に書いてある。色と形の決まりは [palette.md](skills/infographic/references/palette.md) に書いてある。

図で表すものと文字で書くものの良い例と悪い例は [figure-or-text.md](skills/infographic/references/figure-or-text.md) に書いてある。

## スキル

持ち主が自分で呼ぶ作業は、名前が `do-` で始まるスキルにしてある。`disable-model-invocation: true` で、モデルが文脈から選ぶことはない。本文は持ち主が毎回チャットに書く依頼文だけで、手段は本体のスキルにある。

<!-- skills:generated -->
| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/cogload:cognitive-load` | 持ち主に向けて報告、確認、説明を書く前に読む。 |  |
| `/cogload:do-docs-site [資料の主題や元の Markdown]` | Markdown で書いた資料を、サイドバーの項目ごとに別ページになる GitBook 風の HTML にして Artifact で渡す。 | `cogload:gitbook-pages` |
| `/cogload:do-figure [図にしたい内容]` | 説明に使う図を、主役を中心にした 1 つの場面として描き、PNG に書き出す。 | `cogload:infographic` |
| `/cogload:do-slides [スライドの主題と聞き手]` | スライドを作る。 | `cogload:slide-content` |
| `/cogload:gitbook-pages` | Markdown で書いた資料を、GitBook 風の複数ページの HTML にして Artifact で公開する。 |  |
| `/cogload:gitbook-slides` | スライドを、1 枚を 1 ページにした GitBook 風の単一 HTML に組み立て、Artifact と PDF で渡す。 |  |
| `/cogload:infographic` | 説明に使う図を、主役を中心にした 1 つの場面として HTML とインライン SVG で描き、PNG に書き出す。 |  |
| `/cogload:slide-content` | スライドの構成、各スライドの中身、スピーカーノートを、聞き手の問いに答える順で書く。 |  |
| `/cogload:work-proposal-deck` | 業務の提案、見積もり、契約条件をすり合わせる資料を作る。 |  |
<!-- /skills:generated -->
