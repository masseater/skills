---
description: Claude のクラウドセッション環境の仕様と制約を確認するときに読む。
---

# クラウドのセッション

Claude のクラウドコンテナの仕様と制約をまとめる。環境は変わるため、7 日以上前の情報は確かめ直してから使う。

## 環境のセットアップスクリプトの役割

クラウド環境のセットアップスクリプトは各リポジトリの SessionStart フックを動かし、PATH を通し、プラグインを入れるだけの共通の橋渡しに徹する。個々のツールはリポジトリのフックや `mise.toml`、devDependencies、プラグイン自身など使う側で宣言して導入する。プロジェクトを作り直すと消えるため `/mnt/project-files` にはツールを置かず、セットアップスクリプトにもコメントを書かない。

クラウド環境のセットアップスクリプト自体は変更しない。スレッドが古いプラグインのスナップショットで動いているときはスレッドを立て直す。

ドキュメントで禁じられているため、クラウド環境の秘密情報は Claude から設定しない。

Claude が起動する Bash の PATH はランチャーの環境変数のままで、`~/.bashrc` と `/etc/profile.d` は読み込まれない。ツールを優先させるには `/opt/node22/bin` より前にある `~/.local/bin` へ symlink を置く。

セットアップスクリプトの実行結果はコンテナのスナップショットになり、スクリプトを書き換えるまでキャッシュされる。`|| echo warn` で握りつぶした失敗は見えないので、失敗はそのまま落とす。

プロジェクトスレッドのセッションは `/home/user` で始まるため、リポジトリの SessionStart フックは自動で動かない。

## verify を回す

verify は Mac に頼らずクラウドで回す。

`vp` は公式のネイティブインストーラー（`curl -fsSL https://vite.plus | VP_NODE_MANAGER=no bash`）で入れ、npm では入れない。この方式では node と pnpm の shim が無いので、`vp env setup && vp env on` を一度動かす。そのうえで `~/.local/share/vite-plus/bin` を PATH の先頭に置き、Node 26 と pnpm 12 を使う。システムの Node 22 と pnpm 10 では lockfile が書き換わる。

`/opt/node22/bin/vp` にあるグローバルの `vp` は同梱の oxlint binding を読むためパッチが当たらず、lint が `Unknown plugin: 'effecttsgo'` で落ちる。リポジトリのルートにある `node_modules/.bin/vp` を使う。

コンテナの資源は 4 コア、メモリ約 14 GB（cgroup）、書き込み可能ディスク約 40 GB である。`vp check --deny-warnings` は tsgolint・型つきルール・oxlint が重なって 13 GB を超えると SIGKILL で落ちる。コードの不備でなくても「lint failed, Error running tsgolint … SIGKILL」と出力される。`GOMEMLIMIT=4GiB` を付けて `vp run --concurrency-limit 1 verify` で回す。oxlint の JS プラグインが 134 で落ちるときは `NODE_OPTIONS=--max-old-space-size=6144` を足す。

複数のリポジトリにまたがるセッションでは、verify の前に `.github/linux-packages.txt` の apt パッケージを 1 回入れる。入れないと `spawn ssh-keygen ENOENT` で落ちる。

Rust の成果物は 12〜19 GB に膨らみ、`No space left on device` で終わる。`vp` はタスクに `CARGO_*` の環境変数を渡さない。コンテナの `~/.cargo/config.toml` に次の 3 行を書くと、`target/debug` が約 3 GB に収まる。書く先はリポジトリではない。

```toml
[build]
incremental = false
[profile.dev]
debug = 0
[profile.test]
debug = 0
```

空きが足りなくなったら、`target/debug/incremental`、重複したテストバイナリ、`target/release`、`~/.cache/pnpm` を消す。

自動モードの分類器はセッション内の `curl | bash` や weaver の実行、`--no-verify` つきの push、`minimumReleaseAge` を緩める操作を弾く。公開から 1 日未満のパッケージで `vp install` が止まったら、期限が過ぎるまで待つ。

1 行 100 文字を超えると main の commitlint が落ちるため、squash のコミットメッセージは 1 行 100 文字以内に収める。統合で履歴を持ち込んだ PR は squash ではなく merge でマージする。

typst（tako）はプロキシの CA を見ない。次のコマンドで先にパッケージを置く。

```sh
curl https://packages.typst.org/preview/<名前>-<バージョン>.tar.gz | tar -xz -C ~/.cache/typst/packages/preview/<名前>/<バージョン>
```

## 外からセッションを動かす

claude.ai のクラウド API には観測上、次の挙動と制限がある。

`claude --cloud "<依頼>"` でセッションを起動できる（OAuth が要る）。`claude -p "<メッセージ>" --cloud <id>` は既存のセッションにメッセージを送って終了する。個人アカウントでは対話接続はできない。

routine は `POST https://api.anthropic.com/v1/claude_code/routines/{trigger}/fire` で発火する。呼べるのは routine ごとに 1 時間 30 回までで、毎回新しいセッションが立つ。本文 `{"text"}` は 65,536 文字までである。トークンは routine の画面でしか作れない。Agent SDK はクラウドのセッションに触れない。

セッションを読む公開 API は無いが、クラウドセッション内の `claude-code-remote` MCP を使えばほかのセッションを一覧して読める。

プロジェクトのスレッドで作った routine はそのプロジェクトに属し、発火するたびに新しいスレッドとして動く。公開の fire API はプロジェクト所属の routine を `403 this project is paused` で弾き、有効化も Web 画面からしか操作できない。そのため外部 API から指示文つきでプロジェクトのスレッドを直接立てる手段は無い。外部から依頼を渡すときは holon の `send_to_claude` でキューに積み、プロジェクトの常設の受付スレッドに取り出させる（<skill:mstyle#project-operations> の `take-external-requests`）。

### `github:` 依存を足さない

クラウドの外向きプロキシは `codeload.github.com` に 403 を返す。pnpm は `github:owner/repo#sha` をその tarball で解決するため、1 つでもあると `vp install` と全フックが壊れる。プロキシの制限を回避しようとせず、再試行もしない。公開リポジトリの匿名の `git clone` は通る。

### ecosystems へクラウドから push する前

`tako` の描画テストは Typst のパッケージをダウンロードする。クラウドのプロキシでは `TYPST_CERT` が無いと失敗するので、`TYPST_CERT=/root/.ccr/ca-bundle.crt git push` で pre-push の `vp run verify` を通す。

新しく clone したら、`vp install` を短いタイムアウトなしで最後まで走らせる（prepare がクレートを取り込む）。続けて `libs/h56m` で `node bin/build-native.ts` を実行しないと、pre-commit の h56m が `.node` ファイルの欠落で落ちる。

コミットメッセージの検査は `origin/main..HEAD` を対象にする。浅い clone では `origin/main` が古く、過去の squash コミットまで検査して落ちるので、push の前に `git fetch origin main` を実行する。
