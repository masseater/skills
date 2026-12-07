---
description: 新しいライブラリや手段を入れて、古い書き方を置き換えるときに読む。
metadata:
  keywords: 導入, 入れて, 移行, 置き換え, ライブラリ, 乗り換え
---

# 新しいライブラリや手段を入れる

## 基づく原則

- <skill:mstyle-principles#principle-do-everything-at-once>
- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-one-place>

## 手順

そのままタスクの一覧に写す。

1. 入れるものの公式の統合手段（lint ルール・スキル・プラグイン・CLI）を探す。
2. 同じ役目の既存の実装と、それを使っている全リポジトリの箇所を列挙する。
3. [導入しきる手順](../references/integrate.md) に従い、既存の箇所をすべて移す。
4. 旧手段を、lint、型、CI、依存の制約で機械的に使えなくする。
5. 不要になった旧コードと依存を消す。
6. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

入れたものと移した箇所の数を伝え、旧手段をどう封じたかを添える。
