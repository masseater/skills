# 新しい Project の Instructions と最初の project-overview メモを用意する

claude.ai は Project ごとにメモリや履歴が分断されており、共有メモ（`watashi_memory_write` / `watashi_memory_read`）を使う Instructions の書き方がばらつくと、後からキーワードで引けなくなったり NDA 案件の情報が制限なしメモへ漏れたりする。全 Project で共通の Instructions と最初の `project-overview` メモを揃え、Project 横断の知見検索と NDA 隔離を両立させる。

## タイプ選定と NDA 隔離の規則

`project` キーには claude.ai の Project 名をそのまま使う（会話から分かる項目は聞き直さず、不足分だけ持ち主に確認する）。Instructions は `scripts/render-instructions.ts` で `assets/` の部品（`common.txt`・`<タイプ>.txt`・`nda-*.txt`）から生成し、1 文字も変えずに持ち主へ渡して Project Instructions 欄へ貼ってもらう（PC 操作の代行は組まない）。

| 軸                         | 選択肢・扱い                                                                                                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Project タイプ**         | 主な成果物で選ぶ。意思決定と実行＝`task`、調査と結論の記録＝`research`、継続活動の伴走＝`activity`                                                                                                                            |
| **通常 Project**           | 制限付きメモの読み書きを禁じる部品が入り、`group` つきメモは存在しないものとして扱われる                                                                                                                                      |
| **NDA Project（`--nda`）** | 持ち主名やクライアント名を含まない `group` 合言葉を生成する。合言葉はその Project の Instructions と制限付きメモの `group` だけに閉じ込め、外部へ出る文章（PR・Slog・他メモ・要約）には合言葉もクライアント名も絶対に出さない |

最初の `project-overview` メモは持ち主から聞いた目的・制約・現状だけで書き（推測を混ぜず、NDA なら同じ `group` を付与してクライアント名を除く）、この会話で watashi コネクタが使えない場合はその旨を 1 行添えて Instructions だけを渡す。

## 手順

1. Project の名前、タイプ（`task`・`research`・`activity`）、NDA 案件かどうかを持ち主に確認する。会話ですでに分かっている項目は聞き直さない。
2. `project` にその名前を渡して `watashi_memory_read` を呼び、この会話から watashi を読めるか確かめる。
   - 失敗した場合はルールのとおり 1 行で伝え、手順 3 だけ行って手順 4・5 は飛ばす。
   - すでにメモが存在する場合は設定済みのため、既存メモの一覧を見せて Instructions だけ作り直すか持ち主に確かめ、既存メモには手をつけない。
3. Instructions を生成する。

   ```sh
   node plugins/masseater-skills/skills/project-memory/scripts/render-instructions.ts --project "<名前>" --type <タイプ> [--nda]
   ```

   標準出力に Instructions が出力され、`--nda` 指定時は標準エラーに `group=grp-…` も出る。skills リポジトリがない環境では、プラグインキャッシュ内の同じパスにあるスクリプトを使う。出力はチャット本文に貼らず Markdown ファイルへ保存して添付する。

4. 持ち主が話した目的・制約・現状を 15 行以内にまとめ、`watashi_memory_write` に `project`・`name: "project-overview"`・`kind: "context"`・`tags`（2〜5 語）を渡して書き込む。NDA 案件では `group` も渡し、クライアント名を含めない。持ち主がまだ目的を話していなければ 1 文だけ聞いてから書く。
5. 同じ引数で読み戻して内容の一致を確かめ、NDA 案件では `group` なしの検索でヒットしないことも確かめる。
6. Instructions のファイルを添え、claude.ai の該当 Project の Instructions 欄へ貼るよう 1 行で伝える。NDA 案件では合言葉をチャット本文に書かず、添付ファイル内だけに留めること。
