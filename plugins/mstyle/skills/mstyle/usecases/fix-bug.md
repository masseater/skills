---
description: バグ、不具合、エラーを直すときに読む。
metadata:
  keywords: バグ, 不具合, エラー, 壊れた, 動かない, 落ちる, 直して
---

# バグを直す

## 基づく原則

- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-debug-like-a-human>
- <skill:mstyle-principles#principle-make-reproducible>
- <skill:mstyle-principles#principle-do-everything-at-once>

## 手順

そのままタスクの一覧に写す。

1. 症状を、再現できる手順と期待する結果に書き直す。ログインや Access の背後でも、持ち主と同じ経路を通って自分で再現する。
2. 失敗するテストか検査を先に書き、`vp run verify` で落ちることを確かめる。
3. [根本原因の絞り込み](../references/measure/usecases/find-root-cause.md) に従い、観測で原因を 1 つに絞る。原因が分かるまで修正を書かない。
4. 原因を直す。症状を隠す回避策や、検査を緩める変更は入れない。
5. 同じ原因が他の場所にもないか探し、見つかったものもすべて直す。
6. [事後の計測](../references/measure/usecases/postmortem.md) に従い、この不具合を先に検知できた計測を入れる。
7. やらかしが原因なら、[仕組みにする](mechanize.md) の手順で再発を防ぐ。
8. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

原因と直したこと、入れた検知を伝え、確認できずに残った点を添える。
