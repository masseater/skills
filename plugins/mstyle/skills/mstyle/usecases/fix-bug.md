---
description: バグ、不具合、エラーを直すときに読む。
metadata:
  keywords: バグ, 不具合, エラー, 壊れた, 動かない, 落ちる, 直して
---

# バグを直す

## 前提

- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-debug-like-a-human>
- <skill:mstyle-principles#principle-make-reproducible>
- <skill:mstyle-principles#principle-do-everything-at-once>

## 手順

そのままタスクの一覧に写す。

1. 症状を再現手順と期待される結果に書き直す。ログインや Access の配下にある画面でも、持ち主と同じ経路を通って自分で再現する。
2. 失敗するテストか検査を先に書き、`vp run verify` で落ちることを確かめる。
3. [根本原因の絞り込み](../references/find-root-cause.md) に従い、観測結果から原因を 1 つに絞り込む。原因を特定するまで修正コードを書かない。
4. 特定した原因を直す。症状を隠す回避策や検査を緩める変更は入れない。
5. 同じ原因が他の場所にも潜んでいないか探し、見つかった箇所もすべて直す。
6. [事後の計測](../references/postmortem.md) に従い、この不具合を事前に検知できる計測を足す。
7. 作業上のやらかしが原因なら、[仕組みにする](mechanize.md) の手順で再発を防ぐ。
8. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

原因、修正内容、追加した検知手段を伝え、確認できずに残った点を添える。
