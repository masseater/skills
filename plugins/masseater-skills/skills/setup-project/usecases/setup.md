# 新しい Project を設定する

1. Project の名前、タイプ（`task`・`research`・`activity`）、NDA 案件かどうかを持ち主に確認する。会話ですでに分かっている項目は聞き直さない。
2. `project` にその名前を渡して `watashi_memory_read` を呼び、この会話から watashi を読めるか確かめる。
   - 失敗した場合はルールのとおり 1 行で伝え、手順 3 だけ行って手順 4・5 は飛ばす。
   - すでにメモが存在する場合は設定済みのため、既存メモの一覧を見せて Instructions だけ作り直すか持ち主に確かめ、既存メモには手をつけない。
3. Instructions を生成する。

   ```sh
   node plugins/masseater-skills/skills/setup-project/scripts/render-instructions.ts --project "<名前>" --type <タイプ> [--nda]
   ```

   標準出力に Instructions が出力され、`--nda` 指定時は標準エラーに `group=grp-…` も出る。skills リポジトリがない環境では、プラグインキャッシュ内の同じパスにあるスクリプトを使う。出力はチャット本文に貼らず Markdown ファイルへ保存して添付する。
4. 持ち主が話した目的・制約・現状を 15 行以内にまとめ、`watashi_memory_write` に `project`・`name: "project-overview"`・`kind: "context"`・`tags`（2〜5 語）を渡して書き込む。NDA 案件では `group` も渡し、クライアント名を含めない。持ち主がまだ目的を話していなければ 1 文だけ聞いてから書く。
5. 同じ引数で読み戻して内容の一致を確かめ、NDA 案件では `group` なしの検索でヒットしないことも確かめる。
6. Instructions のファイルを添え、claude.ai の該当 Project の Instructions 欄へ貼るよう 1 行で伝える。NDA 案件では合言葉をチャット本文に書かず、添付ファイル内だけに留めること。
