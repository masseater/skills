---
description: リポジトリや仕組みを点検、監査するときに読む。
metadata:
  keywords: 点検, 監査, 棚卸し, チェック, 日次
---

# 点検する、監査する

## 前提

- <skill:mstyle-principles#principle-remove-unused-mechanism>
- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-make-reproducible>

## 手順

そのままタスクの一覧に写す。

1. 日次の点検なら [日次点検](daily-check.md) を読む。チェック名を渡されたときは、対応する検査ファイル（`daily-check-<チェック名>.md`）の手順だけを実行する。
2. 1 つのプロジェクトの設計を点検するなら [設計項目の点検](../references/check-project.md) を、全リポジトリの綻びを洗うなら [繰り返す指摘の一掃](../references/sweep-repeated-corrections.md) を読む。
3. 対象を間引かず、本番環境、ビルド出力、コードの実物を当たって判定する。
4. 機械で一意に判定できる基準は [msch への移し方](../references/move-criteria-to-msch.md) に従って msch へ移す。
5. 見つけた問題は具体的な修正案にして担当スレッドへ送る。別のセッションへ作業を引き渡すときは [引き渡す](handoff.md) に従う。

## 返事

1 通の短い報告で、見つけた問題と送り先、確認できなかった対象を伝える。
