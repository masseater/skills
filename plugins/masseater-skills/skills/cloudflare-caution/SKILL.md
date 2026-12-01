---
name: cloudflare-caution
description: Cloudflare で請求が膨らむ設計を避け、安く済む構成を選ぶ。Cloudflare に載せるものを設計するとき、Worker やバインディングを足すとき、ページやデータの配信方法を決めるとき、ループや再試行を書くときに読む。
metadata:
  derived-from: https://github.com/anantbhandarkar/make-it-right/blob/1e20457d47d6cf4658b131c29204a9a4d1c1d91d/skills/mir-cloud-cloudflare/SKILL.md
---

# cloudflare-caution

Cloudflare はリクエスト数・CPU 時間・読み書き行数・稼働秒数・ニューロンといった細かい単位の従量課金であり、アカウント全体の支出を強制停止する上限もない。1 回あたりの単価が安いため実装中は見過ごされやすいが、閲覧のたびに走る動的生成やループ・再試行のバグ、待機中も課金が続くインスタンスがあると、アクセス数や放置時間がそのまま請求額へ跳ね返る。

1 回のアクセスで消費する課金単位が設計時点で最小化され、ボットや無限ループが起きてもコードと設定の上限で自動的に止まり、日次の実測値で見積もりとのずれを即座に特定できる状態を保つ。

## Workers と Durable Objects

| 機能・罠 | 課金が跳ねる仕組み | 守る設計・設定 |
| --- | --- | --- |
| 静的ページの Worker 経由配信 | `assets.run_worker_first: true` や CSP nonce 生成を入れると、本来無料の[静的アセット配信](https://developers.cloudflare.com/workers/static-assets/)が全アクセス Worker 課金に変わる | 作り置けるものは事前生成する。公開静的ページではインラインスクリプトを外部ファイルへ出して全ページ共通の CSP を `_headers` で付ける（ページ別ハッシュ列挙は `_headers` の 100 件上限で破綻する）。`assets_navigation_prefers_asset_serving`（互換性日 `2025-04-01` 以降で既定）を維持し、`assets.run_worker_first` は認証・API パスだけの配列に絞る。ページ全体ではなく閲覧者ごとに変わる部分だけを動的にする |
| 単一実行の CPU 暴走 | `limits.cpu_ms` の既定値は 30 秒と長く、無限ループや重い処理がそのまま CPU 時間課金になる | コードを持つ全 Worker・Website に [Workers の制限](https://developers.cloudflare.com/workers/platform/limits/)に従い `limits.cpu_ms`（Alchemy では `limits.cpuMs`、未設定は msch の lint が拒否）を付ける。p99 を上限にすると一番遅い正常リクエストを落とすため、本番実測の最大値を少し上回る値にする |
| 公開エンドポイントへの大量アクセス | ボットや連打が Worker・DB・外部 API の課金へ直結する | 公開 API・認証・書き込みの前段にレート制限を置く。ゾーンありなら WAF レート制限ルール、ゾーンなしなら Worker の [Rate Limiting バインディング](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)を使う（バインディングは拠点ごとの近似値で上限を超えても止まらない場合があるため、厳密な上限には WAF ルールか Durable Object のカウンターを使う） |
| 再試行・Queue の自己増殖 | 失敗時の再投入がループし、Queues（64 KB 分割チャンクと再試行ごとに 1 操作課金）や後段が膨張する | Queue コンシューマー・Durable Object の `alarm`・再試行処理は冪等にし、自分自身を再投入せず再投入・再試行の回数上限を付ける |
| 起きたままの Durable Object | 処理していなくても稼働中は使用量によらず `128 MB` 分の GB-秒が課金され続ける | `setTimeout` や外向き接続を残さず、WebSocket Hibernation と `alarm` を使ってスリープさせる |

## Containers

| 機能・罠 | 課金が跳ねる仕組み | 守る設計・設定 |
| --- | --- | --- |
| 待機中も続く稼働課金 | 処理の有無によらず稼働中ずっとインスタンスの最大メモリ・vCPU・最大ディスクが `10 ms` 単位で課金され、どの支出ポリシーでも自動停止できない（定期実行から呼ぶと毎回の待機時間分が丸ごと課金される） | 本番実測の最大メモリに収まる最小タイプを選び、`setInactivityTimeout` / `sleepAfter` は本番の呼び出し間隔が許す最短値にする。呼び出し元マシンで動かせるモデルを Containers に載せない |
| `durable_object` ポリシーのサイズ指定 | `ctx.container.start()` のランタイム `instance` には `basic` を渡せず、過大な名前付き型を選ぶと未使用のメモリ・ディスク割り当て分まで課金される | 名前付き型が合わなければそのまま使わず、実測した最大メモリとディスク使用量から算出したカスタムサイズ `{ vcpu, memoryMib, diskMb }` を渡す |

## Workers AI と AI Gateway

| 機能・罠 | 課金が跳ねる仕組み | 守る設計・設定 |
| --- | --- | --- |
| ゲートウェイ未経由のモデル呼び出し | Workers AI 自体に上限がなく、直接呼ぶと `aiInferenceAdaptiveGroups` の `requestSource` が `rest api` になり、ループや全件ジョブでニューロン課金が止まらない | すべての呼び出しを [AI Gateway](https://developers.cloudflare.com/ai-gateway/) に通し、[支出制限](https://developers.cloudflare.com/ai-gateway/features/spend-limits/)（予算消化時はリセットまで `429` で停止）とキャッシュ（ヒット応答は課金対象外）を設定する。手動や外部からの REST `/ai/run` でも `cf-aig-gateway-id: default` と `cf-aig-metadata`（呼び出し元名）を必ず付ける（ヘッダーなしの呼び出しはプラグインの PreToolUse hook が拒否する） |
| CI ごとの全ファイル推論 | キャッシュミス分が「ファイル数 × CI 実行回数」で毎回課金される | 変更箇所だけを問い合わせ、回答を実行間で残るキャッシュに保存する |

## ストレージ・計測・ログ

書き込みと一覧取得の単価は読み取りより 1〜3 桁高く、ログとトレースもデータ量に応じて課金される。

| 機能・罠 | 課金が跳ねる仕組み | 守る設計・設定 |
| --- | --- | --- |
| 毎回の DB 参照・未変更書き込み・一覧取得 | リクエストごとの D1 読み取り、KV / D1 / DO の細切れ書き込み、KV `list()` の連発で操作単価がかさむ | 動的データは更新頻度に合わせて CDN キャッシュ・Cache API・KV に置き、クライアント側も TanStack Query の `staleTime` で再取得を抑える。書き込みは値が変わったときだけバッチにまとめ、KV は `list()` を避けてキー直引きにする |
| 小さな高頻度ファイルの R2 IA | R2 Infrequent Access は操作単価が Standard より高い（マルチパートアップロードもパートごとに Class A 扱い） | 読み書き頻度の高い小さなファイルには R2 Standard を使う |
| Workers Logs の全件保存 | 取り込み GB と保存 GB-月で課金され、Paid でも保持期間は最長 `7 日`（延長設定なし） | `head_sampling_rate` で必要な分だけサンプリングし、外部転送のみなら `persist: false` にする |
| 7 日超の利用状況集計に生ログを使う | R2 上の数万個の細切れログファイルを読むことになり操作数と処理時間が跳ねる | MCP ツール別の呼び出し回数・所要時間などの集計は `writeDataPoint()` で Workers Analytics Engine へ書き、SQL API で集計する（3 か月保持。Claude Code の OpenTelemetry 出力はツール名がすべて `mcp_tool` に伏せられるため代替にならない） |

障害調査用の生ログを 7 日超残すときは、`workers_trace_events` データセットの Logpush ジョブで R2 へ送り、次の設定をすべて満たす。

- **サンプリングとバケット掃除**：失敗（`ok` 以外の `Outcome`）は全件残し、正常分はサンプリングする。Logpush はジョブごとに毎分 1 個の小さな gzip（作成時の疎通確認では `00010101/test.txt.gz`）を書くため、未完了マルチパートアップロードの中断ルールと保持期限削除のライフサイクルルールを R2 バケットへ付ける。
- **Worker 側設定と失効検知**：フレームワークが既定値を `logpush: false` で上書きすることがあるため、デプロイ後に API で全 Worker の `script-settings` が `logpush: true` か確かめる。連続失敗でジョブが自動無効化された際に気づけるよう、`failing_logpush_job_disabled_alert` の通知ポリシーを作る（2026-11-19 時点で Pipelines / Iceberg テーブル宛ての Logpush はダッシュボードからしか作れない）。
- **無期限・最小権限の R2 キー**：有効期限切れでジョブがエラーなく黙って止まるのを防ぐため、対象バケットの `Workers R2 Storage Bucket Item Write` スコープのみ・有効期限なしの API トークンを権限側で発行し、アクセスキー ID＝トークン `id`、シークレット＝トークン `value` の SHA-256 ハッシュに変換したキーだけをデプロイ側へ渡す。
- **取得時の展開回避**：R2 REST API は gzip を展開した上で `content-type: application/json` を返すため、そのまま JSON パースして NDJSON で落ちないよう `response-content-type=application/octet-stream` を付けて取得する。

## 日次の請求確認

- **事前見積もりと予算アラート**：設計を固める前に「想定アクセス数 × 1 回あたりの Worker 呼び出し数・読み書き行数・操作数・ログ件数」で月額を見積もり、早期検知用にアカウントへ[予算アラート](https://developers.cloudflare.com/billing/manage/optimize-costs/)を設定する（自動停止はしない）。
- **0 ドル超の全件調査**：デプロイ後はダッシュボードの Billable Usage か GraphQL Analytics API で毎日使用量を確かめ、見積もりとずれていれば設計を見直す。**請求額が 0 を超えた日はすべて調査対象**とし、プロダクトからスクリプト・コンテナアプリ・モデルまで掘り下げて原因を特定する。
- **ゲートウェイ漏れ検査**：`aiInferenceAdaptiveGroups` のモデル別リクエスト数と `aiGatewayRequestsAdaptiveGroups` のモデル別リクエスト数を突き合わせ、推論側だけにあるモデル（ゲートウェイ未経由で支出制限が効いていない呼び出し）を洗い出す。

課金単位と Paid プランの単価は次の通り（Workers ほか全般は `2026-10-27` に[Workers 料金ページ](https://developers.cloudflare.com/workers/platform/pricing/)等、Workers AI は `2026-11-16` に[Workers AI 料金ページ](https://developers.cloudflare.com/workers-ai/platform/pricing/)、Containers は `2026-11-17` に Workers 料金ページで確認。見積もり前に最新の料金ページを確かめること）。

| 対象 | 課金単位 | Paid に含まれる枠と超過単価 |
| --- | --- | --- |
| Workers | リクエスト数・CPU 時間 | 月 1,000 万リクエスト（超過 0.30 ドル / 100 万件）、月 3,000 万 CPU ms（超過 0.02 ドル / 100 万 ms） |
| 静的アセット | 課金対象外 | Worker を起動しない限り無料 |
| KV | 読み取り・書き込み・削除・一覧 | 読み取り 0.50 ドル / 100 万件、書き込み・削除・一覧 5.00 ドル / 100 万件 |
| D1 | 読み取り行数・書き込み行数 | 書き込み月 5,000 万行（超過 1.00 ドル / 100 万行）、読み取り 0.001 ドル / 100 万行 |
| Durable Objects | リクエスト数・稼働時間（GB-秒）・行数 | 稼働中は使用量によらず `128 MB` 分の時間を課金、スリープ中は無料 |
| Containers | 稼働中のメモリ（GiB-秒）・vCPU（秒）・ディスク（GB-秒） | メモリ月 25 GiB-時間（超過 0.0000025 ドル / GiB-秒）、vCPU 月 375 vCPU-分（超過 0.000020 ドル / vCPU-秒）、ディスク月 200 GB-時間（超過 0.00000007 ドル / GB-秒） |
| Queues | 操作数 | 64 KB ごとの分割チャンクと再試行もそれぞれ 1 操作 |
| R2 | Class A / Class B 操作・保存容量 | エグレス無料。マルチパートアップロードはパートごとに Class A |
| Workers Logs | ログ量 | `2026-12-01` から [Cloudflare Observability 料金](https://developers.cloudflare.com/observability/pricing/)（取り込み GB と保存 GB-月）へ移行 |
| Workers Logpush | リクエスト数 | 月 1,000 万件（超過 0.05 ドル / 100 万件） |
| Workers Analytics Engine | 書き込みデータポイント数・読み取りクエリ数 | 月 1,000 万データポイント（超過 0.25 ドル / 100 万件）・月 100 万クエリ（超過 1.00 ドル / 100 万件。`2026-11-19` 時点では未課金） |
| Workers AI | ニューロン | 無料枠は UTC 日次 10,000 ニューロン、超過 0.011 ドル / 1,000 ニューロン（`2026-11-23` の 48,614 ニューロン＝0.42 ドル、`2026-11-27` の 18,794 ニューロン＝0.097 ドルは日次計算と一致した一方、`2026-11-12`〜`2026-11-17` は期間単一プール約 300,000 ニューロンのように見えたため、どちらの挙動も前提にせず Billable Usage で確かめる）。AI Gateway キャッシュヒット応答は無料 |
