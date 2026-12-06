# cogload

このプラグインは、Claude Code の持ち主が読む量、覚えておく量、手で打つ量を減らす。報告や資料の組み立て方を定める [cognitive-load](skills/cognitive-load/SKILL.md) や、Markdown から複数ページ資料を生成する [gitbook-pages](skills/gitbook-pages/SKILL.md) などのスキルとフックが入っている。

![cogload が Claude Code の 1 ターンのどこで何をするか](skills/infographic/assets/examples/schematic.svg)

## 使い方

`/plugin install cogload@masseater` でインストールし、`/config` で Cloudflare のアカウント ID と API トークンを設定する。

## 見本

### スライド

[gitbook-slides](skills/gitbook-slides/SKILL.md) で組み立てたデッキの見本 [basic](skills/gitbook-slides/assets/examples/basic/) は、表紙、表、図、スピーカーノートの枚を含む。その全スライドの一覧を次に示す。

![basic の全スライド](skills/gitbook-slides/assets/examples/basic/preview.png)

### インフォグラフィック

[infographic](skills/infographic/SKILL.md) で扱う 4 系統の見本と、要素の種類ごとの色・形の対応を次に示す。型の選び方は [catalog.md](skills/infographic/references/catalog.md) に、色と形の仕様は [palette.md](skills/infographic/references/palette.md) に、図と文字の切り分けは [figure-or-text.md](skills/infographic/references/figure-or-text.md) に書いてある。

| 系統                     | 見本                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------- |
| アイソタイプ             | ![プラグインごとのスキル数](skills/infographic/assets/examples/isotype.svg)             |
| 模式図                   | ![cogload の 1 ターン](skills/infographic/assets/examples/schematic.svg)                |
| 注記付きの図解           | ![GitBook 風のページの各部](skills/infographic/assets/examples/annotated.svg)           |
| エディトリアルのデータ図 | ![サーバー数ごとの書き込み費用](skills/infographic/assets/examples/editorial-chart.svg) |

![要素の種類ごとの色と形](skills/infographic/assets/examples/palette.svg)

## スキル

<!-- skills:generated -->

| 呼び出し                      | 使う場面                                                                                                                                                            | 本体のスキル |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/cogload:cognitive-load`     | 持ち主に向けて報告、確認、説明を書く前に読む。                                                                                                                      |              |
| `/cogload:gitbook-pages`      | Markdown で書いた資料を GitBook 風の複数ページの HTML に変換し、Artifact で公開する。                                                                               |              |
| `/cogload:gitbook-slides`     | スライドを 1 枚 1 ページの GitBook 風単一 HTML に組み立て、Artifact と PDF で渡す。                                                                                 |              |
| `/cogload:infographic`        | 説明に使う図を主役中心の 1 つの場面として HTML とインライン SVG で描き、PNG に書き出す。                                                                            |              |
| `/cogload:skill-reach`        | スキルやルールを書き換える前後に、持ち主の指摘がスキル一覧を通じてモデルに届く割合を測るときと、施策が実際のセッションで効いたかを promptfoo で確かめるときに使う。 |              |
| `/cogload:slide-content`      | スライドの構成、各スライドの中身、スピーカーノートを聞き手の問いに答える順で書く。                                                                                  |              |
| `/cogload:work-proposal-deck` | 業務の提案、見積もり、契約条件をすり合わせる資料を作る。                                                                                                            |              |

<!-- /skills:generated -->
