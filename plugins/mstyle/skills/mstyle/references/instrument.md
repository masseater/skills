---
description: 標準的な計装手段を選んでアプリや処理に適用するときに読む。
---

# 標準的な計装手段を選んで適用する

エージェントから本番の挙動は直接見えず、手書きのタイマーや独自ログを散らすと、書いた本人が思いついた箇所しか測れず、コードが変わると取り残される。実装・修正を始める前に測定方法と再現経路を揃え、プラットフォーム標準や境界の自動計装によってコードの変化へ追従し続ける状態にする。

## 計装の基本原則

手段は **(1) プラットフォーム・ライブラリの公式機能／自動計装 → (2) 既存ツール → (3) `@r_masseater/*` の計測パッケージ → (4) 自作（不適合だった候補をコミットメッセージに明記）** の順で選ぶ。

### 境界での自動計装

外部通信やモデル呼び出し、子プロセス、ファイル I/O など時間や費用を使う処理はすべてスパンにするが、個別関数への手書き埋め込みや外部からのプロセスラップは避け、自動計装・`Effect.fn`・フレームワーク境界の単一ラッパーで網羅する。

### 標準変数と回帰テスト

エクスポーターはエンドポイントを直書きせず標準の `OTEL_*` 環境変数が指定されたときだけ送信させる。送信先バックエンドがない環境では受信用 Worker 等を自作せずローカルの OpenTelemetry Collector（`127.0.0.1:4318`）からファイルへ書き出す。自動計装が黙って止まらないようテストで検証する。

## 環境・用途別の標準手段

該当する領域のリファレンス（[`cloudflare.md`](cloudflare-measurement.md)・[`web-vitals.md`](web-vitals.md)・[`ci.md`](ci-telemetry.md)）も導入前に読むこと。

| 対象                                | 使う手段・パッケージ                                                                                                                                                                                                                                                                                                                     | 挙動・出力先                                                                                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Node.js プロセス**                | `@opentelemetry/auto-instrumentations-node/register`（[ゼロコード計装](https://web.archive.org/web/20261106105442/https://opentelemetry.io/docs/zero-code/js/)）                                                                                                                                                                         | `OTEL_*` でトレース・メトリクス・ログを送出                                                                                                   |
| **Effect プログラム**               | `Effect.fn` / `Effect.withSpan` + `effect/observability` の `OtlpTracer.layerFromConfig`                                                                                                                                                                                                                                                 | Effect スパンを OTLP エクスポート                                                                                                             |
| **Tauri デスクトップアプリ**        | `desktop_shell::telemetry_plugin()` + `traced_commands` + `startScreenTelemetry` + `OtelTracer.layerGlobal`                                                                                                                                                                                                                              | 画面クリック・`fetch`・Web Vitals から IPC・Rust コマンドまで 1 本のトレースで結び、ログフォルダ配下の `telemetry/{traces,logs}.jsonl` に保存 |
| **Cloudflare Workers UI**           | [plover](github:masseater/masseater.dev/libs/plover) + Workers tracing / Logs / D1 分析                                                                                                                                                                                                                                                  | Worker 処理とブラウザ操作・Web Vitals を同一トレースで記録                                                                                    |
| **AI Gateway**                      | `AI.Gateway` の `otel` 設定（[OpenTelemetry 連携](https://web.archive.org/web/20261027112551/https://developers.cloudflare.com/ai-gateway/observability/otel-integration/)）                                                                                                                                                             | コード変更なしでモデル名やトークン数、推定コスト、遅延を OTLP で送出する                                                                      |
| **Web Vitals・画面遷移**            | [`@r_masseater/web-vitals-flow`](github:masseater/ecosystems/libs/web-vitals-flow)                                                                                                                                                                                                                                                       | 初回読込と同一オリジン遷移を実測                                                                                                              |
| **Vitest / Playwright**             | Vitest [`experimental.openTelemetry`](https://web.archive.org/web/20261117201047/https://vitest.dev/guide/open-telemetry) / [Playwright OpenTelemetry](https://web.archive.org/web/20260807120004/https://endform.dev/blog/introducing-playwright-opentelemetry)                                                                         | テスト・各ステップとアプリ側のスパンを連結                                                                                                    |
| **テレメトリのテスト・読取**        | [`@r_masseater/workers-otel/vitest-otlp`](github:masseater/ecosystems/libs/workers-otel)（`semconv: true`、`/collector-files`、`/workers` の `tailWorker()`） + CI の [OpenTelemetry Weaver](https://web.archive.org/web/20260808065252/https://opentelemetry.io/blog/2025/otel-weaver/)                                                 | 送出検証・Collector 出力ファイルの読取・セマンティック規約検査                                                                                |
| **GitHub Actions / パッケージ容量** | ecosystems の `finished.yml` が呼ぶ `ci-telemetry` / [size-limit](https://github.com/ai/size-limit)                                                                                                                                                                                                                                      | ジョブ・ステップ所要時間の計測、バンドルサイズ増加の検出                                                                                      |
| **Claude Code / Fly.io**            | `CLAUDE_CODE_ENABLE_TELEMETRY=1`（トレースは `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1` も。[ガイド](https://web.archive.org/web/20261205152909/https://code.claude.com/docs/en/monitoring-usage)） / Fly.io 管理 Prometheus・Grafana（[ドキュメント](https://web.archive.org/web/20260910134350/https://fly.io/docs/monitoring/metrics/)） | セッション・インフラの組み込みメトリクス取得                                                                                                  |
