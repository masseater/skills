---
description: Cloudflare Workers でトレースや Issues の測定を設定するときに読む。
---

# Cloudflare での測定

`observability.traces.enabled` で [Workers tracing](https://web.archive.org/web/20261122023741/https://developers.cloudflare.com/workers/observability/traces/) を有効にする。SDK を入れなくても、外向き `fetch` や KV・R2・D1、Durable Objects、他 Worker への呼び出しが自動でスパンになる。

`observability.issues.enabled` で [Workers Issues](https://web.archive.org/web/20261116063517/https://developers.cloudflare.com/workers/observability/issues/) を有効にする。未捕捉の例外、5xx レスポンス、エラーログが issue 単位にまとまり、誰かが報告する前に本番障害を記録できる。既定では無効で有効化後のトラフィックしか残らないため、最初から有効にしておくこと。捕捉済みのエラーも issue に載せたいときは `console.error()` で出す。

Effect・TanStack Start・Elysia を使うアプリには [`@r_masseater/workers-otel`](github:masseater/ecosystems/libs/workers-otel) を入れる。Effect のスパン、リクエスト、サーバー関数、Elysia のルートがプラットフォーム標準のスパンと 1 本のトレースにまとまるため、リポジトリごとに Effect トレーサーやスパン用ミドルウェアを自作しないこと。

Alchemy スタックではプロバイダーへ `withWorkersTracing` を渡すだけで、`observability.issues.enabled: true` と構造化ログが有効になる。`observability.logs.invocationLogs` は既定 `false` になり、不要な二重保存を避けられる。自前の `trace-sink` Worker や `masseater-dev-traces` への OTLP destination 付与は廃止済みである。各 Worker に個別の `observability` や互換性日付を書かなければ、後から足した Worker も設定漏れなく自動でトレースされる。`telemetry-sink` のような受信 Worker は自己ループを避けるため `traces.enabled` と `invocationLogs` を `false` にし、`issues.enabled: true` のみ残す。Effect はすべて付属の `run` か `runner` で実行し、`Elysia` もそこから import する。

## In-Isolate Tail Sampling

`@r_masseater/workers-otel/workers-tracing/effect` と Plover の Worker 実行境界では、処理中の構造化ログと子スパン情報をファイバー単位のメモリ内バッファに溜める。リクエスト終了時（`Effect.ensuring`）に事後フラッシュを判定する。

- 失敗（失敗 Cause・未捕捉例外・HTTP 4xx/5xx）、遅延閾値超過（設定可能な `slowThresholdMs`）、`workers-traces` の検証マーカー付きリクエストは 100% フラッシュする。
- それ以外の正常かつ高速なリクエストは設定可能な `tailSampleRate`（既定 `0.01`）の確率でのみ 1 件の Wide Event JSON として出力し、非選出時は 0 バイトで破棄する。

## ブラウザ計装と CI でのスパン検証

ブラウザ側のスパンとログ（Web Vitals やクリックなど）は、OpenTelemetry Browser SDK の OTLP JSON エクスポーターからアプリ自身の Worker へ送る。Worker では `workers-otel` の `browserSpans` と `browserLogs` で受け、Workers Logs に書き込む。送るたびにテレメトリが増えないよう、受信ルート自体はトレース対象から外す。Workers のトレースはリモートの親スパンを受け付けないため、Worker 側のリクエストスパンの `http.request.header.traceparent` 属性でブラウザのトレースと紐づける。

CI でのスパン送出検証には自前の `trace-sink` を使わず、[`@r_masseater/workers-tracing`](github:masseater/ecosystems/libs/workers-tracing)（`workers-traces` CLI）を使う。Telemetry Query API（`POST /accounts/{account_id}/workers/observability/telemetry/query`）から標準保存のスパンを読む。リクエストでは `view: "events"` と `parameters: { datasets: ["otel"] }` の両方が必須である。各デプロイ後に `workers-traces --request <url> --expect <span> --wait <seconds>` を回せば、検証マーカー付きリクエストが強制フラッシュされる。ネイティブ `otel` の `head_sampling_rate < 1`（例: `traceSampleRate: 0.05`〜`0.1`）の Worker でも、届くはずのスパンが途絶えた時点でデプロイジョブを落とせる。

## Analytics Engine と R2 アーカイブの使い分け

| 用途                                                                     | 手段                                                                                                                                                                        | 理由・特徴                                                                                                                          |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 定型メトリクス（ルート・ステータス・所要時間・キャッシュ成否・bot 区分） | `@r_masseater/workers-otel` のヘルパー経由で Workers Analytics Engine（`writeDataPoint`）へ記録                                                                             | Observability のバイト枠を消費せず母集団 100% で集計できる（3 か月保持）                                                            |
| 全量トレース・生ログの 7 日超保持                                        | `observability.traces.persist: false` で標準保持を切り、R2 へ Gzip NDJSON をバッチ保存                                                                                      | 直近 7 日の Telemetry Query API と R2 圧縮アーカイブを `tools/cloudflare-logs`（`worker-logs` CLI）から同じ条件で透過的に検索できる |
| 外部 OTLP バックエンドへの転送のみ                                       | [export destinations](https://web.archive.org/web/20261002111705/https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data/) と `persist: false` | ダッシュボード側に控えを残さず送れる（有料の Workers プランが必要で、メトリクスはエクスポートできない）                             |

## ランタイムと分析の補足

Workers のランタイムは I/O 発生時にしかクロックを進めないため、所要時間が 0 と出るスパンがある点に注意する。サービスバインディング越しや Durable Objects への呼び出しは別トレースになる。

D1 の分析には [GraphQL Analytics API](https://web.archive.org/web/20261108043040/https://developers.cloudflare.com/d1/observability/metrics-analytics/) を使う。`d1QueriesAdaptiveGroups` でクエリごとの所要時間・読み取り行数・書き込み行数を取得でき、CLI からは `wrangler d1 insights` でランキング表示できる（実験的なコマンドのためオプションは変わりうる）。実際の訪問者の体感値は Cloudflare Web Analytics で把握する。
