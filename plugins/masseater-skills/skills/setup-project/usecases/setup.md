# 新しい Project を設定する

1. 持ち主に聞く。Project の名前、タイプ（`task`、`research`、`activity`）、NDA 案件か。すでに会話で分かっていることは聞かない。
2. watashi をこの会話から読めるか確かめる。`watashi_memory_read` を `project` にその名前を渡して呼ぶ。
   - 失敗したら、ルールのとおり 1 行で伝え、手順 3 だけ行って手順 4 と 5 は飛ばす。
   - すでにメモがあれば、その Project は設定済みである。メモの一覧を持ち主に見せ、Instructions だけ作り直すか、確かめる。既存のメモは書き換えない。
3. Instructions を作る。

   ```sh
   node plugins/masseater-skills/skills/setup-project/scripts/render-instructions.ts --project "<名前>" --type <タイプ> [--nda]
   ```

   スクリプトは標準出力に Instructions を、`--nda` のときは標準エラーに `group=grp-…` を出す。skills リポジトリがない環境では、プラグインのキャッシュにある同じパスのスクリプトを使う。出力は Markdown のファイルに保存し、持ち主に渡すファイルとして添付する。チャットには貼らない。
4. `project-overview` を書く。持ち主が話した目的、制約、現状を 15 行以内にまとめ、`watashi_memory_write` に `project`、`name: "project-overview"`、`kind: "context"`、`tags`（2〜5 語）を渡す。NDA 案件では `group` も渡し、クライアント名を入れない。持ち主がまだ何も話していなければ、目的を 1 文だけ聞いて書く。
5. 書いたメモを同じ引数で読み戻し、内容が一致することを確かめる。NDA 案件では、`group` なしで検索して出てこないことも確かめる。
6. 持ち主に、Instructions のファイルを添えて 1 行で伝える。貼る場所は claude.ai のその Project の Instructions 欄である。NDA 案件では、合言葉をチャットに書かない。ファイルだけに入っている。
