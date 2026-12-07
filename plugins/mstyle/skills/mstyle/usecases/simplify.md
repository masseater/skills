---
description: コード、仕組み、スキルを減らす、まとめるときに読む。
metadata:
  keywords: 減らす, まとめる, 削除, 統合, 整理, シンプル
---

# 減らす、まとめる

## 基づく原則

- <skill:mstyle-principles#principle-one-place>
- <skill:mstyle-principles#principle-split-on-facts>
- <skill:mstyle-principles#principle-remove-unused-mechanism>
- <skill:mstyle-principles#principle-do-everything-at-once>

## 手順

そのままタスクの一覧に写す。

1. 対象を決める。コードと設定なら [リポジトリの簡素化](../references/repo-conventions/usecases/simplify-repo.md)、スキル、検査、定期タスク、フックなら [仕組みの簡素化](../references/repo-audit/usecases/simplify-mechanisms.md) を読む。
2. 各要素が防いでいる問題を書き出す。問題が今もあるかを実物で確かめる。
3. 同じ問題を覆う 2 つの仕組みは 1 つにまとめ、問題が消えたものは消す。
4. テレメトリで痕跡のないものは、試しに消す。消したコミットに `Probe-Removed:` を付け、戻すときは `Probe-Restored:` を付ける。
5. 上限を置かず、見つけたものはすべて一度に片付ける。
6. `vp run verify` を通し、PR を出して main へ入れる。

## 返事

消したものとまとめたものを伝え、試しに消したものを添える。
