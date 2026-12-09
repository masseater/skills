---
description: Cloudflare Workers でトレースや Issues の測定を設定するときに読む。
---

# Cloudflare での測定

`observability.traces.enabled` で [Workers tracing](https://web.archive.org/web/20261122023741/https://developers.cloudflare.com/workers/observability/traces/) を有効にする。SDK を入れなくても、外向き `fetch` や KV・R2・D1、Durable Objects、他 Worker への呼び出しが自動でスパンになる。

`observability.issues.enabled` で [Workers Issues](https://web.archive.org/web/20261116063517/https://developers.cloudflare.com/workers/observability/issues/) を有効にする。未捕捉の例外、5xx レスポンス、エラーログが issue 単位にまとまり、誰かが報告する前に本番障害を記録できる。既定では無効で有効化後のトラフィックしか残らないため、最初から有効にしておくこと。捕捉済みのエラーも issue に載せたいときは `console.error()` で出す。

Effect・TanStack Start・Elysia を使うアプリには [`@r_masseater/masseater-utils/workers-tracing`](github:masseater/ecosystems/libs/masseater-utils) を入れる。Effect のスパン、リクエスト、サーバー関数、Elysia のルートがプラットフォーム標準のスパンと 1 本のトレースにまとまるため、リポジトリごとに Effect トレーサーやスパン用ミドルウェアを自作しないこと。

Alchemy スタックでは、プロバイダーへ `withWorkersTracing({ destinations })` を渡すだけで Issues も同時に有効になる。各 Worker に個別の `observability` や互換性日付を書かなければ、後から足した Worker も設定漏れなく自動でトレースされる。Effect はすべて付属の `run` か `runner` で実行し、`Elysia` もそこから import する。あわせて付属の oxlint プリセットを入れ、トレースを通らないコードが lint で落ちるようにしておく。

ブラウザ側のスパンとログ（Web Vitals やクリックなど）は、OpenTelemetry Browser SDK の OTLP JSON エクスポーターからアプリ自身の Worker へ送る。Worker では workers-tracing の `browserSpans` と `browserLogs` で受け、Workers Logs に書き込む。送るたびにテレメトリが増えないよう、受信ルート自体はトレース対象から外す。Workers のトレースはリモートの親スパンを受け付けないので、Worker 側のリクエストスパンの `http.request.header.traceparent` 属性でブラウザのトレースと紐づける。

CI でスパンの送出を検証するには、アカウントごとに一度 `traceSink` をデプロイする。そのうえで各デプロイの後に `workers-traces --request <url> --expect <span> --wait <seconds>` を回す。届くはずのスパンが途絶えればデプロイジョブが落ちる。

トレースとログを OTLP バックエンドへ送るときは [export destinations](https://web.archive.org/web/20261002111705/https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data/) を使う。ダッシュボードでシグナルごとに送信先を 1 つ作り、Worker 設定から名前で参照する（有料の Workers プランが必要で、メトリクスはエクスポートできない）。ダッシュボード側に控えを残さず送るだけなら `persist: false` にする。

Workers のランタイムは I/O 発生時にしかクロックを進めないため、所要時間が 0 と出るスパンがある点に注意する。またサービスバインディング越しや Durable Objects への呼び出しは別トレースになる。

D1 の分析には [GraphQL Analytics API](https://web.archive.org/web/20261108043040/https://developers.cloudflare.com/d1/observability/metrics-analytics/) を使う。`d1QueriesAdaptiveGroups` で、クエリごとの所要時間・読み取り行数・書き込み行数を取得できる。CLI からは `wrangler d1 insights` で同じデータをランキングで表示できる。実験的なコマンドなので、オプションは変わりうる。

実際の訪問者の体感値を把握するには Cloudflare Web Analytics を使う。
