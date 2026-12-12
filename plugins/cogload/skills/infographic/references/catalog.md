---
description: 伝える内容に合う図の種類をカタログから選ぶときに読む。
---

# 図のカタログ

見せたい内容が下の 3 系統のどれに当たるかを決め、対応する型の見本をもとに描き始める。

| 系統           | 示すもの                                                 |
| -------------- | -------------------------------------------------------- |
| 流れと順序     | 手順、分かれ道、繰り返し、段階、日付                     |
| つながりと構造 | 受け渡し相手、親子、内外の範囲、2 軸上の位置、各部の名前 |
| 数値           | 時間変化、大小、基準との差、内訳、量の行き先、個数       |

## 流れと順序

![手順、分かれ道、繰り返し、段階、日付のどれかで、流れと順序の型を選ぶ](../assets/examples/catalog-flow.svg)

| 見せたいこと     | 型                 | 系統   | 見本                                                        |
| ---------------- | ------------------ | ------ | ----------------------------------------------------------- |
| 手順が順に進む   | フロー（左から右） | 模式図 | [schematic.svg](../assets/examples/schematic.svg)           |
| 条件で分かれる   | 分岐つきのフロー   | 模式図 | [branching-flow.svg](../assets/examples/branching-flow.svg) |
| 繰り返す         | サイクル           | 模式図 | [cycle.svg](../assets/examples/cycle.svg)                   |
| 段階で絞られる   | 漏斗               | 模式図 | [tako の funnel](../usecases/draw-with-tako.md)             |
| 日付に沿って並ぶ | タイムライン       | 模式図 | [timeline.svg](../assets/examples/timeline.svg)             |

## つながりと構造

![渡す相手、親子、内と外、2 つの軸、各部の名前のどれかで、つながりと構造の型を選ぶ](../assets/examples/catalog-structure.svg)

| 見せたいこと       | 型               | 系統           | 見本                                                |
| ------------------ | ---------------- | -------------- | --------------------------------------------------- |
| 誰が誰に何を渡すか | 構成図           | 模式図         | [system-map.svg](../assets/examples/system-map.svg) |
| 親と子             | ツリー           | 模式図         | [tree.svg](../assets/examples/tree.svg)             |
| 内と外、範囲       | 入れ子の箱       | 模式図         | [nested.svg](../assets/examples/nested.svg)         |
| 2 つの軸での位置   | 2 軸の位置づけ図 | 模式図         | [tako の quadrant](../usecases/draw-with-tako.md)   |
| 各部の名前と働き   | 注記付きの絵     | 注記付きの図解 | [annotated.svg](../assets/examples/annotated.svg)   |

## 数値

![変化、大小、基準との差、内訳、量の行き先、数のどれかで、数値の型を選ぶ](../assets/examples/catalog-numbers.svg)

| 見せたいこと         | 型             | 系統                     | 見本                                                          |
| -------------------- | -------------- | ------------------------ | ------------------------------------------------------------- |
| 時間でどう変わったか | 折れ線         | エディトリアルのデータ図 | [editorial-chart.svg](../assets/examples/editorial-chart.svg) |
| どちらが大きいか     | 棒グラフ       | エディトリアルのデータ図 | [bar.svg](../assets/examples/bar.svg)                         |
| 目標や上限との差     | 基準線つきの棒 | エディトリアルのデータ図 | [threshold.svg](../assets/examples/threshold.svg)             |
| 何でできているか     | 積み上げ棒     | エディトリアルのデータ図 | [stacked.svg](../assets/examples/stacked.svg)                 |
| 量の行き先           | サンキー図     | エディトリアルのデータ図 | [sankey.svg](../assets/examples/sankey.svg)                   |
| ものを数える         | 同じ記号の列   | アイソタイプ             | [isotype.svg](../assets/examples/isotype.svg)                 |

## 選ぶときの決まり

- 1 枚の図には 1 つの型だけを使う。2 つの関係を示したいときは図を 2 枚に分ける。
- 数値が 3 つ以下で比較対象もなければ、図にせず本文の文字で書く。判断基準は [figure-or-text.md](figure-or-text.md)。
