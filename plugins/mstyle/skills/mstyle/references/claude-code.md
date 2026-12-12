---
description: Claude Code のメモリ機能の仕様を確認するときに読む。
---

# Claude Code

出典は https://code.claude.com/docs/en/memory である。

## メモリ

自動メモリは `~/.claude/projects/<project>/memory/` に、索引 `MEMORY.md` とトピックごとのファイルとして作られる。保存先はマシンローカルで、別マシンやクラウド環境とは共有されない。`<project>` は Git リポジトリから決まるため、同じリポジトリの全ワークツリーが 1 つのディレクトリを共有する。保存先は `settings.json` の `autoMemoryDirectory` で変える。

セッション開始時は `MEMORY.md` の先頭 200 行か 25KB のうち先に達した方まで読み込み、トピックファイルは必要になった時点で読む。索引は 1 エントリ 1 行に収める。

メモリファイルは YAML フロントマターから始め、`type` には `user`、`feedback`、`project`、`reference` のいずれかを指定する。ISO 8601 時刻の `modified` は Claude Code が書き込む。追加フィールドの `kind` と `authority` はフロントマターに、`next-home` と `exit` は本文に書く。

メモリファイルは `cleanupPeriodDays` によるトランスクリプト削除の対象にならない。別の Claude Code セッションから起動したセッションやバックグラウンドセッションでは自動メモリが無効になるため、頼る前に `/memory` で有効か確かめる。

## リポジトリの指示

リポジトリ内の指示は `CLAUDE.md` と `.claude/rules/` に置く。v2.1.277 からは `AGENTS.md` も読み込まれるが、作業ディレクトリとその親に `CLAUDE.md` がない場合に限る。1 つにまとめるときは `CLAUDE.md` から `@AGENTS.md` で取り込む。`CLAUDE.md` は 1 ファイル 200 行未満を目安にし、`@` の取り込みでもコンテキストの消費量は減らない。

## 強制

`CLAUDE.md` と自動メモリはコンテキストにすぎない。必ず守らせたいルールは、モデルの判断を介さず固定イベントで走るフックか、クライアント側で強制される `permissions.deny` などの設定ルールで強制する。
