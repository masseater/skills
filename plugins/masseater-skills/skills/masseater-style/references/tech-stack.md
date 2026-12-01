# 技術スタックと自作の境目

masseater エコシステム全体の完成形と、自作するもの・借りるものの境目を定める。完成形への移行は依頼があった時点で実施し、それまでは各リポジトリの現行規則に従う（正確なバージョンは `masseater.dev` の `pnpm-workspace.yaml` の `catalogs` を正本とする）。

## 現在の標準スタック

汎用性や他環境への互換性は求めず、**Effect・Cloudflare・VoidZero（Vite+）・Claude・GitHub** へのロックイン（公開リポジトリ向け Actions 無料枠や Claude クラウド実行環境を含む）を前提に全レイヤーを揃え、どれにも無い箇所だけを別ツールで補う。

| レイヤー | 採用している技術 |
| --- | --- |
| **言語・ランタイム** | TypeScript 7、Rust、Node.js 26、カタログ管理の pnpm 12（Python は全面不使用、C# は Unity 内部の閉じた箇所のみ例外） |
| **ツールチェーン・検査** | `vp` で動かす Vite+ 1.x（Vite 8・Rolldown・Vitest 5・Oxlint・Oxfmt・Vite Task）、`tsrs` + `@effect/tsgo` + `oxlint-tsgolint`、リポジトリ検査 `msch`、未使用・類似コード検出 `fallow` |
| **コア・UI・フルスタック** | Effect 4（Schema・RPC・SQL・Config・OTel・`@effect/vitest`）、Effect UI + `plover`（Cloudflare Workers 上で動作） |
| **インフラ・認証・データ** | Alchemy 2（Cloudflare リソースを Effect 宣言、秘密値は `Config.Redacted` と Cloudflare Secrets Store）、Cloudflare Access（AI はクレデンシャルブローカー経由で入る）、D1（`plover` アプリは `@effect/sql-d1`、旧アプリは `drizzle-orm`）+ `better-auth`、Cloudflare DNS（`.jp` は必要時に検討） |
| **テスト・計測** | `vp test`（Vitest 5、`@vitest/browser-playwright`、Miniflare）と `cargo test`。全層 OpenTelemetry（`plover`・`workers-tracing` で Worker とブラウザのトレースを自動取得） |

## 完成形の状態と決定事項

「これが欲しい」と言うだけで権限付与など最小限の手作業を除き自動で構築・動作する状態を目指す。対象領域は VST 等の音楽プラグイン、ゲーム・Mod、Discord、wiki、意思決定モデル研究、3D（Unity・Blender。将来的な代替ツールの自作も許容）に及び、未確定の要素は必要になった時点で構築する。

- **設定の一元化**：各リポジトリの設定は単一の `vite.config.ts` に集約してルートに設定ファイルや `.gitignore` を置かず、`vite.config.ts` から `.git/info/exclude` を生成する。
- **決済・配布・対応環境**：決済は Stripe のみ（ライセンスサーバーは作らない）。配布先は npm と crates.io のみとし、PC 向けは Windows・macOS・Linux で動かす（常駐プロセスや他配布先は必要時に追加）。音楽プラグインは VST3 を基本とし（Logic Pro 向け AU 同梱は未定）、3D 形式は FBX・`.blend`・glTF を扱う。
- **モデルと外部要望**：claude.ai の品質を活かして Claude を主軸にしつつ用途に応じて他モデルも併用する。外部利用者からの機能要望は原則受け付けない。

## 自作と借用の境目

仕様が固まったコアは借り、他者 OSS の合意フローを待たず日常の不満をその場で AI 修正したい「開発者が触れる表面とつなぎ目」および自分専用ライブラリだけを自作する（それ以外は既存手段を使う）。

| 区分 | 該当するもの | 理由・条件 |
| --- | --- | --- |
| **借りる** | 言語仕様準拠のコア（`oxc` クレート群、`tsgo`/`tsrs`、`rustc`、`rust-analyzer`、`cargo metadata`）、設計の良い外部 API・基盤（Cloudflare、Claude、Vite Task のキャッシュ・リモートキャッシュ） | 仕様が固定されており、作り直しても保守負担が増えるだけで得るものがない |
| **自作する** | TS と Rust を統合するモノレポ管理、Vite+ 拡張（Cargo グラフ統合・OTLP/Workers Logs 送出・`.git/info/exclude` 生成）、lint・format・テストの統一入口（コアは `oxc` 等を借用）、汎用ライブラリに合わせると効率が落ちる自分専用ライブラリ | 合意手順を省いて問題を即座に直せ、自分の用途に最短で合わせられる |
| **借りたものを直す** | 拡張ポイントがなく上流修正の見込みもない箇所の最小パッチ・フォーク（例：`package.json` しかノードに持てない Vite Task グラフへの入口追加） | 欠けた箇所だけに限定し、上流互換の維持は不要（必要な変更だけ選んで取り込む） |
| **作らない** | OS、独自のプログラミング言語、公開パッケージの利用者向け自動移行コマンド | 環境差分の吸収コストが見合わないため、移行はコーディングエージェントに任せる |
