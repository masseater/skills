---
description: Claude Code のメモリ機能の仕様を確認するときに読む。
---

# Claude Code

出典は https://code.claude.com/docs/en/memory に基づく。

## メモリ

`~/.claude/projects/<project>/memory/` に自動メモリが作られ、索引 `MEMORY.md` とトピックごとの個別ファイルが並ぶ。保存先はマシンローカルであり、別マシンやクラウド環境とは共有されない。`<project>` は Git リポジトリから決まるため、同じリポジトリの全ワークツリーが 1 つのディレクトリを共有する。保存先を変えるときは `settings.json` の `autoMemoryDirectory` を指定する。

## リポジトリ

リポジトリ内の指示は `CLAUDE.md` と `.claude/rules/` に置く。v2.1.277 からは `AGENTS.md` も直接読み込まれるが、作業ディレクトリとその親ディレクトリに `CLAUDE.md` がない場合に限られる。ファイルを 1 つにまとめるときは `CLAUDE.md` から `@AGENTS.md` で取り込む。

## 仕組み

フックは固定イベントでシェルコマンドとして走り、モデルの判断を介さず適用される。`permissions.deny` などの設定ルールはクライアント側で強制される。

## 制限とフィールド

セッション開始時は `MEMORY.md` の先頭 200 行か 25KB のうち先に達した方まで読み込み、トピックファイルは必要になった時点で読み込む。索引は 1 エントリにつき 1 行に収める。

メモリファイルは YAML フロントマターから始め、`type` には `user`、`feedback`、`project`、`reference` のいずれかを指定する。ISO 8601 時刻の `modified` は Claude Code が自動で書き込む。追加フィールドの `kind` と `authority` はフロントマターに置き、`next-home` と `exit` は本文に書く。

`CLAUDE.md` は 1 ファイル 200 行未満を目安にする。`@` による取り込み（import）を使ってもコンテキストの消費量は減らない。

公式ドキュメントにあるとおり、`CLAUDE.md` と自動メモリはあくまでコンテキストであり、強制力のある設定ではない。必ず守らせたいルールはフックか設定ルールで強制する。

メモリファイルは `cleanupPeriodDays` によるトランスクリプト削除の対象にならない。

別の Claude Code セッションから起動したセッションやバックグラウンドセッションでは自動メモリが無効になるため、頼る前に `/memory` で有効・無効を確かめる。
