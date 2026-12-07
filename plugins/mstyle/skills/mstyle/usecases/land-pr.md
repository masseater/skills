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
2. 手元で `vp run verify` を 1 回通し、落ちたらフックを迂回せず原因を直す。`vp` の運用規則は [`vite-plus`](../references/vite-plus.md)、クラウドセッションでの実行手順は [`cloud-session`](../references/cloud-session.md) を読む。
3. コミットメッセージに変更の理由と、根拠にした測定条件・測定結果を書く。
4. PR を開く。並行する PR があるときは [並列 PR の入れ方](../references/land-parallel-prs.md) に従う。
5. リポジトリの運用（マージキュー投入か手動の squash マージ）に従って持ち主の許可を待たず main へ入れる。キューの仕様は [`github-actions`](../references/github-actions.md) を読む。原則を変更する PR だけは持ち主がマージする。
6. main の verify を確かめる。落ちていれば [赤い main を直す](red-main.md) に進む。

## 返事

PR のリンクとマージ完了の有無を伝える。
