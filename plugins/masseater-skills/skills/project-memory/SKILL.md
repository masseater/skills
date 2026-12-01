---
name: project-memory
description: claude.ai Project のメモリと記録を扱うときに使う。新しい Project の Instructions と最初の project-overview メモの用意、MEMORY.md とノートの整理、前の週の作業を watashi の週次の記録として残す作業が対象である。NDA 案件の Project を作るときにも使う。
argument-hint: "[Project 名、整理の指示、または週の月曜の日付 YYYY-MM-DD]"
---

# project-memory

claude.ai では、Project ごとにメモリと履歴を分離しており、追加されて整理されないメモリは、持ち主が設定したルールとその根拠が埋もれるまで、重複や完了済みアイテムが増え続ける。共有メモの記述方法が異なれば、後からキーワードで検索できなくなり、NDA契約の情報が制限のないメモに漏れ出す。週の成果を誰も回収しなければ、それは保存されず、持ち主は後から振り返ることができない。

持ち主が定めた恒久ルールとその理由が漏れなく探せるまま、メモリが最小サイズで最新の内容だけを保ち、新しい Project は共通の Instructions と最初の project-overview メモで始まり、毎週の作業が週次の記録として残る。

## ユースケース

状況に合う手順を読むこと。

- [`setup-project`](usecases/setup-project.md)。新しい Project の Instructions を部品から生成し、最初の project-overview メモを書く。
- [`memory-tidy`](usecases/memory-tidy.md)。持ち主の決まりとその理由を落とさずに、MEMORY.md とリンク先のノートを統合・整理する。
- [`weekly-review`](usecases/weekly-review.md)。前の週（月曜〜日曜、JST）の作業を洗い出し、watashi の週次の記録として portal の /weeks に残す。
