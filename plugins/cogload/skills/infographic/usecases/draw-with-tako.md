# tako での描画

型に対応する部品が用意されている図は HTML と SVG を手で書かず、[`@r_masseater/tako`](https://www.npmjs.com/package/@r_masseater/tako) で描く。内容から配置が自動で決まるため図ごとに座標や余白を選び直さずに済み、種類ごとの色と形も [palette.md](../references/palette.md) と同じ値で出力される。

## 部品と型

| 型                       | 部品                      |
| ------------------------ | ------------------------- |
| フロー（主役の数字つき） | `flow`                    |
| 分岐つきのフロー         | `fork`                    |
| サイクル                 | `cycle`                   |
| 漏斗                     | `funnel`（`charts.typ`）  |
| タイムライン             | `timeline`                |
| 構成図                   | `sysmap`                  |
| ツリー                   | `tree`                    |
| 入れ子の箱               | `nested`                  |
| 2 軸の位置づけ図         | `quadrant`                |
| 注記付きの絵             | `annotated`               |
| 折れ線                   | `trend`（`charts.typ`）   |
| 棒グラフ、基準線つきの棒 | `bars`                    |
| 積み上げ棒               | `stacked`（`charts.typ`） |
| サンキー図               | `sankey`（`charts.typ`）  |
| 同じ記号の列             | `isotype`                 |

16 種の型のうち部品が合わない図（絵そのものを描く図や、既存部品の組み合わせにない構図）だけは、[SKILL.md](../SKILL.md) の手順どおり HTML とインライン SVG で手書きする。その際、tako 側に部品として足せないかもあわせて検討する。

## 手順

1. [SKILL.md](../SKILL.md) に従って図の主役と場面を決める。
2. 作業ディレクトリに `figure.typ` を書く。先頭に `#import "/.tako/tako.typ": *` と `#show: figure` を置き、部品へ要素の `kind`（`person`、`system`、`data`、`amount`、`condition`、`outside`）、`icon`（Material Symbols の名前）、短い `body` を渡す。`charts.typ` の部品を使う場合は `#import "/.tako/charts.typ": *` も足す。各部品の引数は [tako の README](https://github.com/masseater/ecosystems/tree/main/libs/tako#readme) も読むこと。
3. `bunx @r_masseater/tako render figure.typ` を実行し、`figure.light.svg` と `figure.dark.svg` を生成する。
4. 生成された SVG をブラウザで開いて PNG に書き出し、[SKILL.md](../SKILL.md) の「書き出した PNG の確認」と同じ観点で画像を目視確認する。

## 文字の扱い

tako が出力する SVG では文字が `<text>` ではなく図形の輪郭になる。検索、翻訳、音声読み上げで文字を拾わせたい箇所には `--format pdf` で書き出した PDF を使うこと。日本語の描画には Noto Sans CJK JP を入れておく。また `charts.typ` は初回描画時に Typst の配布元から primaviz を取得するため、ネットワーク接続が要る。
