---
description: メモリエントリの書式と書くべき内容を確認するときに読む。
---

# メモリエントリの形

1 つのエントリを 1 ファイルで記録し、索引は 1 エントリ 1 行にして、読み込むツールのうち最も小さい読み取り上限に収める。エントリは次の 3 種類に分かれる。

## ポインター

ダッシュボードの URL やその話題を管轄するリポジトリなど、何がどこに置かれているかを 1 行で指し示す。ポインターを集めたものが振り分け表になる。

## 保留

本来の置き場所は決まっているものの、権限不足や持ち主の未承認、別スレッドの編集中といった理由で今はまだ書き込めない項目を指す。

## 観察

1 回だけ気づいた事象を記録する。2 回目に起きた時点で規則へ昇格させる。

```yaml
name: long-runs-location
description: Long runs go to the cloud now; ask the owner again in a month
kind: pending # pointer | pending | observation
authority: owner # owner | derived | observed
next-home: project instructions of this project
exit: the owner answers the question again
source: decision card answer
```

移す先の置き場所（`next-home`）か外す条件（`exit`）が欠けているエントリは、次回の整理で本来の置き場所へ移すか削除する。1 つのエントリは 1 つのストアだけに置く。単一プロジェクト内で閉じるならエージェント自身のメモリを使い、別プロジェクトや別ツールからも参照するなら MCP 経由の共有メモリを使う。
