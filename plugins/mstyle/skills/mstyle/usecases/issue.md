---
description: 持ち主のリポジトリに issue を立てるとき、issue を書き直すときに読む。
metadata:
  keywords: issue, 起票, 目的, 完成状態, body
---

# issue を立てる

上流のリポジトリに出す issue は [上流](upstream.md) に従う。

`masseater/masseater.dev` 以外のリポジトリでは issue 機能を無効にしているため、どのリポジトリに関する作業でも持ち主の issue は `masseater/masseater.dev` に立てる。

## 前提

- <skill:mstyle-principles#principle-write-only-unknowns>
- <skill:mstyle-principles#principle-one-place>
- <skill:mstyle-principles#principle-write-natural-japanese>

## 手順

そのままタスクの一覧に写す。

1. `gh api -X GET search/issues -f q='repo:masseater/masseater.dev <キーワード> is:issue'` で重複を探す。あれば新しく立てず、その issue の body を書き直す。
2. タイトルに完成状態を 1 文で書く。
3. body には `## 目的` と `## 完成状態` の 2 節だけを書き、経緯や現状の説明は入れない。
4. 完成状態は達成したかを客観的に判定できる文で箇条書きにする。
5. 他製品の評価や批判（「作りが悪い」など）は書かず、不採用のものは「〜は使わない」と決定事実だけを書く。
6. 「作る予定はない」のような見込みを書かない。
7. body だけで完結させ、コメント（リプライ）で補足しない。内容を改めるときは body 自体を書き換える。

## 返事

issue のリンクを伝える。
