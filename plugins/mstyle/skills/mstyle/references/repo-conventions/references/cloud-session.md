# クラウドのセッション

このページは、この作業が動く Claude のクラウドコンテナについての事実を記す。環境は変わるので、7 日より古くなったものは確かめ直してから使う（2026-11-28 時点）。

## 環境のセットアップスクリプトが持つもの

クラウド環境のセットアップスクリプトは、各リポジトリの SessionStart フックを回し、PATH にツールを繋ぎ、プラグインを入れるだけの汎用の糊にする。ツールは使う側（リポジトリのフック・`mise.toml`・devDependencies・プラグイン自身）が宣言して入れる。`/mnt/project-files` にツールを置かない（プロジェクトを作り直すと消える）。セットアップスクリプトにもコメントを書かない。(owner, 2026-11-15)

クラウド環境のセットアップスクリプトは変えない。スレッドが古いプラグインのスナップショットで動いているときは、スレッドを立て直す。(owner, 2026-11-29)

クラウド環境の秘密情報は、ドキュメントが禁じているので Claude が設定しない。

Claude の Bash の PATH はランチャーの環境変数のままで、`~/.bashrc` と `/etc/profile.d` は効かない。ツールを既定にするには、`/opt/node22/bin` より前にある `~/.local/bin` へ symlink を置く。

セットアップスクリプトの結果はコンテナのスナップショットとして、スクリプトを変えるまでキャッシュされる。`|| echo warn` で握りつぶした失敗は見えないので、失敗はそのまま落とす。

プロジェクトのスレッドのセッションは `/home/user` で始まるので、リポジトリの SessionStart フックは自動では動かない。

## verify を回す

verify は Mac に頼らずクラウドで回す。(owner, 2026-10-29)

`vp` は公式のネイティブインストーラー（`curl -fsSL https://vite.plus | VP_NODE_MANAGER=no bash`）で入れ、npm では入れない。(owner, 2026-10-29) この方式では node と pnpm の shim が無いので、`vp env setup && vp env on` を一度動かす。そのうえで `~/.local/share/vite-plus/bin` を PATH の先頭に置き、Node 26 と pnpm 12 を使う。システムの Node 22 と pnpm 10 では lockfile が書き換わる。

`/opt/node22/bin/vp` のグローバルな `vp` は同梱の oxlint binding を読むのでパッチが効かず、lint が `Unknown plugin: 'effecttsgo'` で落ちる。リポジトリのルートで `node_modules/.bin/vp` を使う。

コンテナは 4 コア、メモリ約 14 GB（cgroup）、書き込めるディスク約 40 GB である。`vp check --deny-warnings` は tsgolint、型つきルール、oxlint が重なって 13 GB を超え、SIGKILL される。そのとき出力は「lint failed, Error running tsgolint … SIGKILL」と読め、コードの失敗ではない。`GOMEMLIMIT=4GiB` を付けて `vp run --concurrency-limit 1 verify` で回す。oxlint の JS プラグインが 134 で落ちるときは `NODE_OPTIONS=--max-old-space-size=6144` を足す。

複数のリポジトリにまたがるセッションでは、verify の前に `.github/actions/setup/linux-packages.txt` の apt パッケージを 1 回入れる。入れないと `spawn ssh-keygen ENOENT` で落ちる。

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

自動モードの分類器は、セッション内の `curl | bash`、weaver の実行、`--no-verify` の push、`minimumReleaseAge` を緩める操作を拒否する。公開から 1 日未満のパッケージで `vp install` が止まるときは、期限が過ぎるのを待つ。

squash のコミットメッセージは 1 行 100 文字以内にする。超えると main の commitlint が落ちる。統合で履歴を持ち込んだ PR は、squash ではなく merge でマージする。

typst（tako）はプロキシの CA を見ない。次のコマンドで先にパッケージを置く。

```sh
curl https://packages.typst.org/preview/<名前>-<版>.tar.gz | tar -xz -C ~/.cache/typst/packages/preview/<名前>/<版>
```

## 外からセッションを動かす

次は 2026-11-14 時点で観測した claude.ai のクラウド API の挙動である。

`claude --cloud "<依頼>"` でセッションを起動できる（OAuth が要る）。`claude -p "<メッセージ>" --cloud <id>` は既存のセッションにメッセージを送って終了する。個人アカウントでは対話接続はできない。

routine は `POST https://api.anthropic.com/v1/claude_code/routines/{trigger}/fire` で発火する。呼べるのは routine ごとに 1 時間 30 回までで、毎回新しいセッションが立つ。本文 `{"text"}` は 65,536 文字までである。トークンは routine の画面でしか作れない。Agent SDK はクラウドのセッションに触れない。

セッションを読む公開 API は無い。クラウドのセッション内の `claude-code-remote` MCP は、ほかのセッションを一覧し読める。

プロジェクトのスレッドが作った routine はプロジェクトに属し、発火のたびにそのプロジェクトの新しいスレッドとして動く。公開の fire API は、プロジェクトの routine を `403 this project is paused` で断り、有効化も web の画面でしかできない。したがって、外部の API から指示文つきでプロジェクトのスレッドを直接立てる手段は無い。動く形は、プロジェクトの外の routine を Worker が発火し、その受付セッションがプロジェクトのチャットへ 1 行投稿して、コーディネーターが `list_events` で原文を読む形である。

### `github:` 依存を足さない

クラウドの外向きプロキシは `codeload.github.com` に 403 を返す。pnpm は `github:owner/repo#sha` をその tarball で解決するため、1 つでもあると `vp install` と全フックが壊れる。プロキシの制限を回避しようとせず、再試行もしない。公開リポジトリの匿名の `git clone` は通る。

### ecosystems へクラウドから push する前

`tako` の描画テストは Typst のパッケージをダウンロードする。クラウドのプロキシでは `TYPST_CERT` が無いと失敗するので、`TYPST_CERT=/root/.ccr/ca-bundle.crt git push` で pre-push の `vp run verify` を通す。

新しく clone したら、`vp install` を短いタイムアウトなしで最後まで走らせる（prepare がクレートを取り込む）。続けて `libs/h56m` で `node bin/build-native.ts` を実行しないと、pre-commit の h56m が `.node` ファイルの欠落で落ちる。

コミットメッセージの検査は `origin/main..HEAD` を対象にする。浅い clone では `origin/main` が古く、過去の squash コミットまで検査して落ちるので、push の前に `git fetch origin main` を実行する。
