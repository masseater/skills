---
description: コード、仕組み、スキルを減らす、まとめるときに読む。
metadata:
  keywords: 減らす, まとめる, 削除, 統合, 整理, シンプル
---

# 減らす、まとめる

## 前提

- <skill:mstyle-principles#principle-one-place>
- <skill:mstyle-principles#principle-split-on-facts>
- <skill:mstyle-principles#principle-remove-unused-mechanism>
- <skill:mstyle-principles#principle-do-everything-at-once>

## 手順

そのままタスクの一覧に写す。

1. 対象を決める。コードと設定なら [リポジトリの簡素化](../references/simplify-repo.md)、スキル、検査、定期タスク、フックなら [仕組みの簡素化](simplify-mechanisms.md) を読む。
2. 各要素が防いでいる問題を書き出し、その問題が今も実在するかを実物で確かめる。
3. 同じ問題を扱う複数の仕組みは 1 つに統合し、防ぐ対象が消えたものは削除する。
4. テレメトリに記録が一切出ていない仕組みは試しに削除する。削除コミットには `Probe-Removed:` を付け、問題が起きて戻すときは `Probe-Restored:` を付ける。
5. 件数に上限を設けず、見つけた対象はすべて一度に片付ける。
6. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

削除したものと統合したものを伝え、試しに削除した対象があれば添える。
