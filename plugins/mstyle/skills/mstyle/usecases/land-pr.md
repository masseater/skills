---
description: 変更をコミットして PR を出し、main へマージするときに読む。
metadata:
  keywords: PR, マージ, コミット, push, squash, main へ入れる
---

# 変更を main へ入れる

## 前提

- <skill:mstyle-principles#principle-proceed-without-asking>
- <skill:mstyle-principles#principle-fix-root-cause>

## 手順

そのままタスクの一覧に写す。

1. `vp test run --since-last-run` で変更に関わるテストを回す。
2. `vp run verify` を手元で 1 回通す。フックは迂回しない。落ちたら原因を直す。`vp` の運用規則は [`vite-plus`](../references/vite-plus.md)、クラウドのセッションで回すときは [`cloud-session`](../references/cloud-session.md) を読む。
3. コミットメッセージに「なぜ」と、根拠にした測定の条件と結果を書く。
4. PR を開く。並行する PR があるときは [並列 PR の入れ方](../references/land-parallel-prs.md) に従う。
5. リポジトリの決まり（マージキューか、自分で squash マージか）に従って main へ入れる。キューの仕組みは [`github-actions`](../references/github-actions.md) に書いてある。持ち主に許可を聞かない。原則を変える PR だけは、持ち主がマージする。
6. main の verify を確かめる。赤ければ [赤い main を直す](red-main.md) に進む。

## 返事

PR のリンクと、入ったかどうかを伝える。
