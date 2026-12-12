---
description: 日次点検で Cloudflare の請求増大要因と無制限の従量課金を見つけるときに読む。
---

# Cloudflare の請求増大要因と無制限の従量課金を見つける

Cloudflare の費用はコード差分の見た目ではなく本番の挙動（ループ・再試行・上限なしのモデル呼び出し）で決まり、数日後に請求となって現れるまでリポジトリの検査には映らない。複数リポジトリで共有するアカウント全体の利用量を Workers Paid プランの基本枠内に収め、超過しうるすべての従量課金要素に IaC 上の上限を設定するか、未設定分を漏れなく報告できている状態を保つ。

設計上の罠、無料枠、単価、請求期間と請求の読み方は [`cloudflare-caution`](cloudflare-caution.md) に従う。

## 本番使用量の集計

`mirucord` などの他リポジトリも含めたアカウント全体の本番利用量を、請求期間単位で Workers Paid の基本枠と照合する。Workers や Durable Objects、D1、Queues などは GraphQL Analytics API で確かめる。Observability と AI Gateway は masseater.dev の `work-metrics cloudflare`（`tools/work-metrics`）で確かめる。このコマンドは請求期間か任意期間について次を出す。

| 読む元                                                   | 出す値                                                                                                      |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GET /accounts/{account_id}/workers/observability/usage` | データセット別・サービス別の非圧縮取り込み量とイベント単価、7 日ローリング保持換算容量、Paid 無料枠の消化率 |
| `aiGatewayRequestsAdaptiveGroups`                        | ゲートウェイ・モデル別のリクエスト数、キャッシュヒット率、推定費用                                          |
| 全デプロイ済み Worker の `observability` 設定            | 未サンプリング設定と二重保存（`invocation_logs: true` や不要な OTLP export destination の残存）             |

## Observability の自動降格ガバナー

`tools/work-metrics` の `daily` タスク（`cloudflare-governor`）は、直近 24 時間のアカウント合計取り込み量が `1.2 GB / 24h` を超えると動く。寄与上位の Worker へ Workers Settings API（`PUT /accounts/{account_id}/workers/scripts/{script_name}/settings`）を送る。そして `observability.logs.head_sampling_rate` と `observability.traces.head_sampling_rate` を `0.01` へ下げる。対象 Worker 名、24 時間のバイト量、変更前後のサンプリング率は 1 回だけ通知する。

降格が発火していたときや二重保存が見つかったときは、対象 Worker の IaC を根本から直す。点検する項目は次の 4 つである。

- `withWorkersTracing` のサンプリング率
- `invocationLogs: false`
- AI Gateway の `cf-aig-collect-log: "false"`
- 定型メトリクスを Workers Analytics Engine へ分けているか

サンプリング指定のない Cron・Queue・高頻度キャッシュや RPC を受ける Worker は、`verify` の `worker-sampling` が検出する。

## Workers AI と AI Gateway 上限の実効確認

モデルごとに `aiInferenceAdaptiveGroups` と `aiGatewayRequestsAdaptiveGroups` のリクエスト数を突き合わせる。`aiInferenceAdaptiveGroups` は `requestSource` で集計し、`aig binding` 以外の呼び出しを洗い出す。それがゲートウェイと上限を素通りした呼び出しである。`ai-gateway` データセットへの本文の常時保存が混入していないかも確かめる。

AI Gateway のドル建て上限は結果整合で、ゲートウェイ経由の呼び出しにしか効かない。稼働中のゲートウェイの `spend_limits` を読む。上限で 429 になった記録か、上限内に収まった課金実績を確かめるまでは「上限有効」と呼ばず、未確認として報告する。

仕組みの疎通は、masseater.dev の `main` で `task` ワークフローの `verify-gateway-cap` を `repository` 資格情報で走らせて確かめる。極小の上限を付けた一時ゲートウェイで、200 の後に 429 が返るかを見る。ただし `default` ルール自体を証明するには、本番での 429 か課金の確認が要る。

## 迷子 Worker の判定

元のリポジトリがアーカイブされていても、モノレポのワークスペースに移って稼働している Worker があり、手動で止めても次のデプロイで復活する。不要・放置と判定する前に、全リポジトリの `alchemy.run.ts` から所有スタックと最終デプロイ日時を確かめる。

## 報告基準

IaC で上限が掛かっていない従量課金源と費用を押し上げる設計をすべて報告し、無料枠・基本枠を超えて **1 日あたり \$0.10 超**を増やすものには持ち主の承認が要ると明記する。
