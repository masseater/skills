---
name: setup-project
description: 新しい claude.ai Project を作ったときに、その Project の Instructions を仕上げ、watashi の最初の project-overview メモを書く。Project 間でメモリを引き継げるようにしたいとき、NDA 案件の Project を作るときに使う。
---

# setup-project

## このスキルが存在する理由と目指すべき状態

このスキルが必要な理由は、claude.ai の Project ごとにメモリと過去のチャットの検索が分かれていて、別の Project で分かったことや決めたことが引き継がれないからである。引き継ぎの置き場は watashi のメモ（`watashi_memory_write` と `watashi_memory_read`）だが、Instructions の書き方が Project ごとにばらつくと、読む順序、書く時点、書かないことが揃わず、あとで探しても見つからない。NDA 案件の内容を、制限のないメモに書いてしまう事故も起きる。

このスキルが目指す状態は、どの Project も同じ約束で watashi を使い、別の Project で分かったことを名前を知らなくてもキーワードで見つけられ、NDA 案件の内容は同じ group を渡した呼び出しにしか出ないことである。そのために、Project を作るたびに、型どおりの Instructions と最初の `project-overview` メモを用意する。

## ルール

- `project` のキーは、claude.ai の Project の名前をそのまま使う。持ち主に Project の名前、タイプ、NDA 案件かを聞く。会話で分かっていることは聞かない。
- タイプは 3 つである。決めて実行する作業の Project は `task`、調べて結論を残す Project は `research`、特定の活動に付き添う Project は `activity` とする。迷ったら、主な成果物が決定か、調べた結論か、活動の記録かで選ぶ。
- Instructions は `scripts/render-instructions.ts` が `assets/` の部品を組んで作る。出力は 1 字も直さず、そのまま貼れる形で渡す。部品を言い換えると、Project ごとに約束がずれる。
- NDA 案件では group の合言葉を `--nda` が作る。持ち主もクライアント名も合言葉に使わない。合言葉は、その Project の Instructions と制限付きメモの `group` にだけ書く。この Project の外に出る文章（PR、Slog、ほかのメモ、チャットの要約）には、合言葉もクライアント名も書かない。
- NDA 案件でない Project の Instructions には、制限付きのメモを読まず書かないという部品が入る。group を持つメモは、その Project からは存在しないものとして扱う。
- 最初の `project-overview` は、持ち主が話した目的、制約、現状だけで書く。推測で埋めない。NDA 案件では、同じ group を付けて書き、クライアント名を入れない。
- claude.ai の Project の Instructions 欄は、セッションからは設定できない。出来上がった Instructions を持ち主に渡し、貼ってもらう。持ち主の PC に触れる手順は組まない。
- watashi のコネクタがこの会話で使えないときは、使えないことを 1 行で伝え、Instructions だけを渡す。メモは書かない。

## ユースケース

- 新しい Project を設定する：[`setup`](usecases/setup.md)

## 参照

- Instructions の部品（日本語）は `assets/` にある。共通部分は `common.txt`、タイプ別は `task.txt`、`research.txt`、`activity.txt`、NDA は `nda-other.txt` と `nda-engagement.txt`。
