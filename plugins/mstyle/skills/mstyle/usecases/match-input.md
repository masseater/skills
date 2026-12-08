---
description: 文字列や入力の一致判定、抽出、分割、置換、パースを書くときに読む。
metadata:
  keywords: 正規表現, RegExp, regex, マッチ, match, パース, parse, 抽出, 置換, 分割
---

# 一致・抽出・パースを書く

## 前提

- <skill:mstyle-principles#principle-read-structure-not-pattern>
- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-fix-root-cause>

## 手順

そのままタスクの一覧に写す。

1. 自分のコードやフック、スクリプトが出力する値を後から読む処理なら、表示用の文字列をパースせず、最初から JSON や型付きの値で受け渡す形に変える。
2. 外部から受け取る入力に文法や木構造、仕様上の区切りがあるか確かめ、[一致とパースの手段](../references/matching.md) と [既存の手段の探し方](../references/find-before-build.md) からその形式自身の公式リーダー、パーサー、標準 API を選ぶ。
3. 構造のない単一の文字列を判定・分解するときも、まず `Str.startsWith`、`Str.endsWith`、`Str.includes`、`Str.split`、`Set.has` などの固定文字列の操作か文字単位の走査で書く。
4. 上のどれでも表せず、[一致とパースの手段](../references/matching.md) の「正規表現を残す境界」に当てはまるときだけ最後の手段として正規表現を使う。使うときは `u` フラグと先頭・末尾か境界の固定を入れ、エスケープやクォート、入れ子記号が混ざる入力でずれないことを [プロパティテスト](../references/test-property-based.md) などで確かめる。
5. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

選んだリーダーや判定手段と、正規表現を使わずに済ませた理由（最後の手段として残した場合はその境界条件）を伝える。
