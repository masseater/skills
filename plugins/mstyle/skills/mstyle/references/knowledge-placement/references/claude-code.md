---
description: Claude Code の CLAUDE.md とメモリの読み込み方を確かめるときに読む。
---

# Claude Code

https://code.claude.com/docs/en/memory より。

## メモリ

`~/.claude/projects/<project>/memory/` の自動メモリ。メモリごとに1つのトピックファイルが用意され、索引 `MEMORY.md` が付与される。マシンローカルであり、ファイルはマシン間やクラウド環境間で共有されない。`<project>` はGitリポジトリ由来であるため、すべてのワークツリーで1つのディレクトリを共有する。`settings.json` の `autoMemoryDirectory` で場所を変更する。

## リポジトリ

`CLAUDE.md` と `.claude/rules/`。`AGENTS.md` は v2.1.277 から直接読み込まれるが、作業ディレクトリまたはその上位に `CLAUDE.md` がない場合に限る。ファイルを 1 つに保つには、`CLAUDE.md` から `@AGENTS.md` で取り込む。

## 仕組み

フックは固定イベントでシェルコマンドとして実行され、モデルの判断に従って適用される。`permissions.deny` などの設定ルールはクライアントによって強制される。

## 制限とフィールド

セッション開始時に読み込まれるのは、`MEMORY.md` の先頭 200 行または 25KB のうち先に来た方までである。トピックファイルは必要なときに読み込まれる。索引は 1 エントリにつき 1 行にする。

メモリファイルはYAMLのフロントマターから始まる。`type`には`user`、`feedback`、`project`、または`reference`を指定する。Claude Codeは、ISO 8601の時刻である`modified`を自身で書き込む。`kind` と `authority` は追加のフィールドとしてフロントマターに置き、`next-home` と `exit` は本文に書く。

`CLAUDE.md` は 1 ファイル 200 行未満を目安にする。取り込み（import）でコンテキストの費用は減らない。

公式の文書は、`CLAUDE.md` と自動メモリはコンテキストであり、強制される設定ではないと述べている。必ず守らせたいルールは、フックか設定のルールにする。

メモリファイルは、`cleanupPeriodDays` のトランスクリプトクリーンアップの対象外となる。

自動メモリは、別の Claude Code セッションが起動したセッションとバックグラウンドセッションでは無効になる。頼る前に `/memory` の切り替えを確かめる。
