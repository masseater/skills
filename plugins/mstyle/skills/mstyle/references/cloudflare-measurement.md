---
description: Cloudflare Workers でトレースや Issues の測定を設定するときに読む。
---

# Cloudflare での測定

[Workers tracing](https://web.archive.org/web/20261122023741/https://developers.cloudflare.com/workers/observability/traces/) は SDK なしで外向き `fetch`、KV・R2・D1、Durable Objects、他 Worker への呼び出しをスパンにする。[Workers Issues](https://web.archive.org/web/20261116063517/https://developers.cloudflare.com/workers/observability/issues/) は未捕捉の例外、5xx レスポンス、エラーログを issue にまとめる。Issues は既定で無効で、有効化後のトラフィックしか残らないため最初から有効にする。捕捉済みのエラーも載せたいときは `console.error()` で出す。

Effect のアプリには [`@r_masseater/workers-otel`](github:masseater/ecosystems/libs/workers-otel) を入れ（`plover` アプリは組み込み済み）、Effect はすべて付属の `run` か `runner` で実行する。Effect のスパンがプラットフォーム標準のスパンと 1 本のトレースにまとまるので、トレーサーやスパン用ミドルウェアを自作しない。

Alchemy スタックではプロバイダーへ `withWorkersTracing` を渡す。トレース、`issues.enabled: true`、構造化ログが有効になり、`invocationLogs` は `false` になる。各 Worker に個別の `observability` や互換性日付を書かなければ、後から足した Worker も自動でトレースされる。`telemetry-sink` のような受信 Worker は自己ループを避けるため `traces.enabled` と `invocationLogs` を `false` にし、`issues.enabled: true` だけ残す。

## In-Isolate Tail Sampling

`workers-otel/workers-tracing/effect` と plover の Worker 実行境界は、構造化ログと子スパンをファイバー単位でメモリに溜め、リクエスト終了時に出すかを決める。

- 失敗（失敗 Cause・未捕捉例外・HTTP 4xx/5xx）、`slowThresholdMs` 超過、`workers-traces` の検証マーカー付きリクエストは全件出す。
- それ以外は `tailSampleRate`（既定 `0.01`）の確率で 1 件の Wide Event JSON として出し、選ばれなければ 0 バイトで捨てる。

## ブラウザ計装と CI でのスパン検証

ブラウザのスパンとログ（Web Vitals やクリックなど）は、OpenTelemetry Browser SDK の OTLP JSON エクスポーターからアプリ自身の Worker へ送る。Worker は `workers-otel` の `browserSpans` と `browserLogs` で受けて Workers Logs に書く。受信ルート自体はトレース対象から外す。Workers のトレースはリモートの親スパンを受け付けないため、Worker 側のリクエストスパンの `http.request.header.traceparent` 属性でブラウザのトレースと結ぶ。

CI のスパン検証には自前の sink を使わず、[`@r_masseater/workers-tracing`](github:masseater/ecosystems/libs/workers-tracing) の `workers-traces` を各デプロイ後に回す。引数は `--request <url> --expect <span> --wait <seconds>` である。検証マーカー付きリクエストは強制的に出される。そのため `head_sampling_rate < 1` の Worker でも、届くはずのスパンが途絶えた時点でデプロイジョブを落とせる。Telemetry Query API（`POST /accounts/{account_id}/workers/observability/telemetry/query`）を直接叩くときは `view: "events"` と `parameters: { datasets: ["otel"] }` の両方が要る。

## Analytics Engine と R2 アーカイブの使い分け

| 用途                                                                     | 手段                                                                                                                                                                        | 特徴                                                                                                                               |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 定型メトリクス（ルート・ステータス・所要時間・キャッシュ成否・bot 区分） | `@r_masseater/workers-otel/analytics-engine` 経由で Workers Analytics Engine（`writeDataPoint`）へ書く                                                                      | Observability の枠を消費せず母集団 100% で集計できる（3 か月保持）                                                                 |
| 全量トレース・生ログの 7 日超保持                                        | `observability.traces.persist: false` で標準保持を切り、`@r_masseater/workers-otel/r2-archive` で R2 へ Gzip NDJSON をバッチ保存                                            | 直近 7 日の Telemetry Query API と R2 アーカイブを masseater.dev の `worker-logs`（`tools/cloudflare-logs`）で同じ条件で検索できる |
| 外部 OTLP バックエンドへの転送のみ                                       | [export destinations](https://web.archive.org/web/20261002111705/https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data/) と `persist: false` | ダッシュボード側に控えを残さず送れる（有料の Workers プランが必要で、メトリクスはエクスポートできない）                            |

## ランタイムと分析の補足

- Workers のランタイムは I/O 発生時にしかクロックを進めないため、所要時間が 0 と出るスパンがある。サービスバインディング越しや Durable Objects への呼び出しは別トレースになる。
- D1 の分析には [GraphQL Analytics API](https://web.archive.org/web/20261108043040/https://developers.cloudflare.com/d1/observability/metrics-analytics/) の `d1QueriesAdaptiveGroups` でクエリごとの所要時間と読み書き行数を取る。CLI では `wrangler d1 insights`（実験的でオプションは変わりうる）。
- 実際の訪問者の体感値は Cloudflare Web Analytics で見る。
