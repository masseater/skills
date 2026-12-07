---
description: main の CI や verify が落ちているときに読む。
metadata:
  keywords: CI, 赤い, 落ちた, verify, main が壊れた, ビルド失敗
---

# 赤い main を直す

## 前提

- <skill:mstyle-principles#principle-fix-root-cause>
- <skill:mstyle-principles#principle-measure>

## 手順

そのままタスクの一覧に写す。

1. [赤い main の直し方](../references/fix-red-main.md) を読む。ワークフローが原因なら [`github-actions`](../references/github-actions.md)、audit の失敗なら [`vulnerabilities`](../references/vulnerabilities.md) も読む。
2. オープン中の `red-main/` ブランチの PR を探し、あればその head からブランチを切って上に積む。
3. 失敗したジョブのログから、失敗 1 件ごとに原因を特定する。
4. 失敗 1 件につき根本原因を直す PR を 1 本出す。検査の無効化や閾値の引き下げでやり過ごさない。
5. main の verify が成功に戻ったことを確かめる。

## 返事

原因と、直した PR を伝える。
