---
description: 別のセッションへ引き渡す依頼文や、貼り付け用のプロンプトを出すときに読む。
metadata:
  keywords: プロンプト, コピペ, 引き渡し, 依頼文, 投げる, send_to_claude, 別スレッド
---

# 作業を別のセッションへ引き渡す

## 前提

- <skill:mstyle-principles#principle-one-place>
- <skill:mstyle-principles#principle-write-only-unknowns>
- <skill:mstyle-principles#principle-write-natural-japanese>

## 手順

そのままタスクの一覧に写す。

1. 目的や完成状態、見つけた欠陥はプロンプトへ書かず、[issue](issue.md) に従って `masseater/masseater.dev` の issue 本文を先に更新する。
2. プロンプトは対象の issue リンクだけで指し、issue と重なる仕様や経緯を書かない。
3. 実行順序や重複起動の抑止など、その回の実行条件がある場合だけ 1〜2 行で添える。

## 返事

正本にした issue のリンクと、そのまま貼り付けられる短いプロンプトを伝える。
