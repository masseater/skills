---
description: Vite+ の vp にインストール・実行・検査・テストを一本化するときに読む。
---

# Vite+ の `vp` にインストールと実行・検査・テストを一本化する

Vite+ の公式案内は `vp create` のときに `AGENTS.md` へ書き写される仕組みで、公式スキルはない（[#2781](https://github.com/voidzero-dev/vite-plus/issues/2781) と [#560](https://github.com/voidzero-dev/vite-plus/issues/560)）。そのため各リポジトリの写しは、バージョンが上がるたびに古くなる。基本的な使い方はインストール済みの `node_modules/vite-plus/AGENTS.md` から直接読む。詳しい引数は `vp help` や `node_modules/vite-plus/docs` で調べる。ここでは masseater のリポジトリに共通する運用規則だけを定める。

手元・フック・CI のどこでも同じ `vp` の入口から同じ結果を出し、`vp run verify` が通った時点で作業完了とする（`pnpm`・`pnpx`・`npx` は直接叩かず、`--no-verify` で pre-push フックを飛ばさない）。

## テストとタスクの設計

### 変更後の差分テスト

編集後はルートで `vp test run --since-last-run` を回す（初回に全テストの依存ファイルを Vitest キャッシュへ記録し、2 回目以降は変更ファイルを読むテストと前回失敗分だけを Git 非依存で選ぶ）。テストのスイート全体は CI が `vp run ci` で回す。

### verify にテストを入れない

`verify` は pre-push フックが回す静的な検査だけにする。`test` と `cargo-test` は `ci` タスクに入れ、CI だけが回す。ワークスペースの `verify` もテストに依存させず、`cargo` タスクは fmt と clippy だけにして `cargo test` は `cargo-test` に分ける。msch の `tested-verify` がこれを検査する。

### 組み込みコマンドの直叩き

`build: "vp build"` のような中継タスクは作らず、`vp build` や `vp pack` を直接呼ぶ。`vp run -r` は同名タスクを定義した全パッケージで一斉実行するときだけ使う。

### モノレポ全体ツールのルート集約

Vitest や `fallow` はルートで 1 回だけ動かし、各パッケージに同じ検査タスクを複製しない。Vitest はルートの `test.projects` に `pnpm-workspace` と同じ glob を置き、パッケージでないものは `!` で除外する。ワークスペースの直下に `.gitkeep` などは置かない。

### `verify` と `fallow` の接続

新しい検査はルートの `vite.config.ts` のタスクとして書き、`verify` の `dependsOn` に入れる。`run` の設定を別ファイルへ切り出すと `fallow` がバイナリの使用箇所を拾えなくなるので、切り出さない。タスクからしか呼ばれないファイルは、そのワークスペースの `vite.config.ts` の `msch.fallow.entry` に glob で足す。

## タスクキャッシュの境界

Vite Task は読んだファイルを入力・書いたファイルを出力として自動記録し、build やコード生成もキャッシュから復元できるため、原則としてキャッシュを有効にする。

| 設定               | 対象となるタスク                                                        | キャッシュ不調時の扱い                                                                                                 |
| ------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **有効（既定）**   | lint、型検査、テスト、build、リポジトリ内ファイルだけで結果が定まる生成 | `cache: false` で隠さず、`vp run --last-details` で混入した生成物等を特定して読まないよう直すか `cache.input` から外す |
| **`cache: false`** | deploy・destroy、外部通信を伴う生成、実測タスク、`dev` 等の常駐プロセス | リポジトリ外の状態で結果が変わるものだけに限定する                                                                     |

### `dependsOn` と devDependencies

`dependsOn` の `{ task, from: "dependencies" }` は devDependencies のワークスペースをたどらず、待たずにタスクが始まる。`"<パッケージ名>#<タスク名>"` のように、パッケージ名つきでタスクを書く。
