---
description: 持ち主のリポジトリに issue を立てるとき、issue を書き直すときに読む。
metadata:
  keywords: issue, 起票, 目的, 完成状態, body
---

# issue を立てる

上流のリポジトリに出す issue は [上流](upstream.md) に従う。

持ち主の issue は、作業がどのリポジトリのものでも `masseater/masseater.dev` に立てる。ほかのリポジトリは issue 機能を切ってある。

## 前提

- <skill:mstyle-principles#principle-write-only-unknowns>
- <skill:mstyle-principles#principle-one-place>
- <skill:mstyle-principles#principle-write-natural-japanese>

## 手順

そのままタスクの一覧に写す。

1. `gh api -X GET search/issues -f q='repo:masseater/masseater.dev <キーワード> is:issue'` で重複を探す。あれば新しく立てず、その issue の body を書き直す。
2. タイトルに完成状態を 1 文で書く。
3. body には `## 目的` と `## 完成状態` だけを書く。目的と完成状態のみを書くこと。経緯や現在の状況は書かないこと。
4. 完成状態は、満たしたかどうかを確かめられる文で箇条書きにする。
5. 評価や、他の製品を貶す表現（「作りが悪い」など）を書かない。使わないものは「〜は使わない」のように決定だけを書く。
6. 「作る予定はない」のような見込みを書かない。
7. body だけ見ればわかるようにする。コメント（リプライ）で補足しない。直すときは body を書き換える。

## 返事

issue のリンクを伝える。
