---
description: Claude のクラウドセッション環境の仕様と制約を確認するときに読む。
---

# クラウドのセッション

環境は変わるため、7 日以上前の情報は確かめ直してから使う。

## 環境のセットアップスクリプト

セットアップスクリプトは各リポジトリの SessionStart フックを動かし、PATH を通し、プラグインを入れるだけの橋渡しに徹する。個々のツールはリポジトリのフックや `mise.toml`、devDependencies、プラグイン自身で宣言して入れる。プロジェクトを作り直すと消えるため `/mnt/project-files` にはツールを置かず、スクリプトにはコメントを書かない。

- セットアップスクリプト自体は変更しない。クラウド環境の秘密情報も Claude から設定しない（ドキュメントで禁じられている）。スレッドが古いプラグインのスナップショットで動いているときはスレッドを立て直す。
- 実行結果はコンテナのスナップショットになり、スクリプトを書き換えるまでキャッシュされる。`|| echo warn` で握りつぶした失敗は見えないので、失敗はそのまま落とす。
- Claude が起動する Bash は `~/.bashrc` と `/etc/profile.d` を読まない。ツールを優先させるには `/opt/node22/bin` より前にある `~/.local/bin` へ symlink を置く。
- プロジェクトスレッドのセッションは `/home/user` で始まるため、リポジトリの SessionStart フックは自動で動かない。

## verify を回す

verify は Mac に頼らずクラウドで回す。

- `vp` は npm ではなく `curl -fsSL https://vite.plus | VP_NODE_MANAGER=no bash` で入れる。続けて `vp env setup && vp env on` を一度動かす。`~/.local/share/vite-plus/bin` を PATH の先頭に置き、Node 26 と pnpm 12 を使う。システムの Node 22 と pnpm 10 では lockfile が書き換わる。
- `/opt/node22/bin/vp` は同梱の oxlint binding を読み、lint が `Unknown plugin: 'effecttsgo'` で落ちる。リポジトリの `node_modules/.bin/vp` を使う。
- コンテナは 4 コア、メモリ約 14 GB（cgroup）、書き込み可能ディスク約 40 GB である。`vp check --deny-warnings` が 13 GB を超えると、コードの不備でなくても「lint failed, Error running tsgolint … SIGKILL」で落ちる。`GOMEMLIMIT=4GiB` を付けて `vp run --concurrency-limit 1 verify` で回す。oxlint の JS プラグインが 134 で落ちるときは `NODE_OPTIONS=--max-old-space-size=6144` を足す。
- 複数のリポジトリにまたがるセッションでは、verify の前に `.github/linux-packages.txt` の apt パッケージを入れる。入れないと `spawn ssh-keygen ENOENT` で落ちる。
- Rust の成果物は 12〜19 GB に膨らみ `No space left on device` で終わり、`vp` はタスクに `CARGO_*` を渡さない。リポジトリではなくコンテナの `~/.cargo/config.toml` に次を書くと `target/debug` が約 3 GB に収まる。空きが足りなければ `target/debug/incremental`、重複したテストバイナリ、`target/release`、`~/.cache/pnpm` を消す。

```toml
[build]
incremental = false
[profile.dev]
debug = 0
[profile.test]
debug = 0
```

- 自動モードの分類器は `curl | bash`、weaver の実行、`--no-verify` つきの push、`minimumReleaseAge` を緩める操作を弾く。公開から 1 日未満のパッケージで `vp install` が止まったら、期限が過ぎるまで待つ。
- main の commitlint は 1 行 100 文字を超えると落ちるため、squash のコミットメッセージは 1 行 100 文字以内にする。統合で履歴を持ち込んだ PR は squash ではなく merge でマージする。
- コミットメッセージの検査は `origin/main..HEAD` を対象にする。浅い clone では過去の squash コミットまで検査して落ちるので、push の前に `git fetch origin main` を実行する。

### `github:` 依存を足さない

外向きプロキシは `codeload.github.com` に 403 を返し、pnpm は `github:owner/repo#sha` をその tarball で解決するため、1 つでもあると `vp install` と全フックが壊れる。プロキシの制限を回避しようとせず、再試行もしない。公開リポジトリの匿名の `git clone` は通る。

### ecosystems

- 新しく clone したら、`vp install` を短いタイムアウトなしで最後まで走らせる（prepare がクレートを取り込む）。
- typst（`tako`）はプロキシの CA を見ない。描画テストを含む pre-push の `vp run verify` は、`TYPST_CERT=/root/.ccr/ca-bundle.crt git push` で通す。または次のコマンドで先にパッケージを置く。

  ```sh
  curl https://packages.typst.org/preview/<名前>-<バージョン>.tar.gz | tar -xz -C ~/.cache/typst/packages/preview/<名前>/<バージョン>
  ```

## 外からセッションを動かす

観測した挙動と制限である。

- `claude --cloud "<依頼>"` でセッションを起動できる（OAuth が要る）。`claude -p "<メッセージ>" --cloud <id>` は既存のセッションにメッセージを送って終了する。個人アカウントでは対話接続はできない。
- routine は `POST https://api.anthropic.com/v1/claude_code/routines/{trigger}/fire` で発火する。呼べるのは routine ごとに 1 時間 30 回までで、毎回新しいセッションが立つ。本文 `{"text"}` は 65,536 文字まで、トークンは routine の画面でしか作れない。Agent SDK はクラウドのセッションに触れない。
- セッションを読む公開 API は無いが、クラウドセッション内の `claude-code-remote` MCP でほかのセッションを一覧して読める。
- プロジェクトのスレッドで作った routine はそのプロジェクトに属し、発火のたびに新しいスレッドとして動く。公開の fire API はプロジェクト所属の routine を `403 this project is paused` で弾く。有効化も Web 画面からしかできないため、外部 API から指示文つきでプロジェクトのスレッドを立てる手段は無い。外部から依頼を渡すときは holon の `send_to_claude` でキューに積み、常設の受付スレッドに取り出させる（<skill:mstyle#project-operations> の `take-external-requests`）。
