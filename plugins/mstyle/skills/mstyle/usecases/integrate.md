# 新しいライブラリや手段を入れる

## 基づく原則

- `principle-do-everything-at-once`
- `principle-find-before-build`
- `principle-one-place`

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
