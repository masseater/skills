---
name: setup-project
description: 新しい claude.ai Project を作ったときに、その Project の Instructions を仕上げ、watashi の最初の project-overview メモを書く。Project 間でメモリを引き継げるようにしたいとき、または NDA 案件の Project を作るときに使う。
---

# setup-project

claude.ai は Project ごとにメモリや履歴が分断されており、共有メモ（`watashi_memory_write` / `watashi_memory_read`）を使う Instructions の書き方がばらつくと、後からキーワードで引けなくなったり NDA 案件の情報が制限なしメモへ漏れたりする。全 Project で共通の Instructions と最初の `project-overview` メモを揃え、Project 横断の知見検索と NDA 隔離を両立させる。

## タイプ選定と NDA 隔離の規則

`project` キーには claude.ai の Project 名をそのまま使う（会話から分かる項目は聞き直さず、不足分だけ持ち主に確認する）。Instructions は `scripts/render-instructions.ts` で `assets/` の部品（`common.txt`・`<タイプ>.txt`・`nda-*.txt`）から生成し、1 文字も変えずに持ち主へ渡して Project Instructions 欄へ貼ってもらう（PC 操作の代行は組まない）。

| 軸 | 選択肢・扱い |
| --- | --- |
| **Project タイプ** | 主な成果物で選ぶ。意思決定と実行＝`task`、調査と結論の記録＝`research`、継続活動の伴走＝`activity` |
| **通常 Project** | 制限付きメモの読み書きを禁じる部品が入り、`group` つきメモは存在しないものとして扱われる |
| **NDA Project（`--nda`）** | 持ち主名やクライアント名を含まない `group` 合言葉を生成する。合言葉はその Project の Instructions と制限付きメモの `group` だけに閉じ込め、外部へ出る文章（PR・Slog・他メモ・要約）には合言葉もクライアント名も絶対に出さない |

最初の `project-overview` メモは持ち主から聞いた目的・制約・現状だけで書き（推測を混ぜず、NDA なら同じ `group` を付与してクライアント名を除く）、この会話で watashi コネクタが使えない場合はその旨を 1 行添えて Instructions だけを渡す。

## ユースケース

選んだ手順も読むこと。

- [`setup`](usecases/setup.md)。Instructions を生成し、最初の `project-overview` メモを作成する
