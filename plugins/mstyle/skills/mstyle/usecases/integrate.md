---
description: 新しいライブラリや手段を入れて、古い書き方を置き換えるときに読む。
metadata:
  keywords: 導入, 入れて, 移行, 置き換え, ライブラリ, 乗り換え
---

# 新しいライブラリや手段を入れる

## 前提

- <skill:mstyle-principles#principle-do-everything-at-once>
- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-one-place>

## 手順

そのままタスクの一覧に写す。

1. 導入先に公式の統合手段（lint ルールやプラグイン・スキル・CLI）がないか探す。
2. 同じ役割を担う既存実装と、その利用箇所を全リポジトリから洗い出す。
3. [導入しきる手順](../references/integrate.md) に従い、既存の利用箇所をすべて置き換える。
4. lint や型検査、CI、依存制約で旧手段を機械的に使えなくする。
5. 不要になった旧コードと依存パッケージを削除する。
6. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

導入したものと置き換えた箇所数を伝え、旧手段をどう封じたかを添える。
