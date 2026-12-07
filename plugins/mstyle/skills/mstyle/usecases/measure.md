---
description: 計測するとき、性能や費用、Cloudflare の使用量を改善するときに読む。
metadata:
  keywords: 計測, 測って, 遅い, 性能, 費用, コスト, 使用量, テレメトリ, 無料枠
---

# 計測する、性能や費用を改善する

## 前提

- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-estimate-worst-case>
- <skill:mstyle-principles#principle-make-reproducible>
- <skill:mstyle-principles#principle-debug-like-a-human>

## 手順

そのままタスクの一覧に写す。

1. [計測の手順](../references/measure-hypothesis.md) に従い、数値か型付きの判定で答えが決まる 1 文の問いを立てる。
2. 測定を始める前に、仮説・採用基準値・結論を左右する観点を書き出す。
3. 下の表から対象に合う既存の計測手段を選び、足りなければ手書きのタイマーや独自ログを足さず [計装の選び方](../references/instrument.md) に従って計装する。
4. 測り始める前に、[計測を確かめる](verify-measurement.md) の手順で計測データが届いており問いに答えられる状態かを確かめる。
5. 本番か本番と同構成の環境で測る。手元の数値は計装が動くかの疎通確認にだけ使う。
6. 改善するときは [改善の手順](../references/improve.md) に従い、変更を 1 つずつ当てて測り直し、採用するかを決める。
7. 測れなかった観点は推測だと明記し、都合の悪い数値もそのまま出す。
8. 測定条件・実行コマンド・結果をコミットメッセージに書く。

## 返事

問い、測った値、結論を伝え、測れなかった観点を添える。

## 何を、どうやって、どこで測るか

| 何を                                                                                               | どうやって                                                                                                                                                                                                                                                       | どこに出るか、どう読むか                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Workers のリクエスト、外向き通信、ストレージ（KV・R2・D1）と Durable Objects の呼び出し | Alchemy のプロバイダーに `withWorkersTracing({ destinations })` を渡す。Effect、TanStack Start、Elysia のアプリは `@r_masseater/masseater-utils/workers-tracing` の `run` か `runner` で動かす（[Cloudflare での測定](../references/cloudflare-measurement.md)） | Workers のトレースとログ、Workers Issues。CI では masseater.dev の `@r_masseater/workers-tracing` の `workers-traces --request <url> --expect <span> --wait <seconds>` で、届くはずのスパンを読み戻す   |
| ブラウザの操作、Web Vitals と Worker の処理のつながり                                              | OpenTelemetry Browser SDK から、アプリ自身の Worker の `browserSpans` と `browserLogs` へ送る                                                                                                                                                                    | Workers Logs。Worker 側のスパンの `http.request.header.traceparent` でブラウザのトレースと結ぶ                                                                                                          |
| ページの読み込みと画面遷移の Core Web Vitals                                                       | masseater.dev の `@r_masseater/web-vitals-flow`（Lighthouse のユーザーフロー。[Web Vitals](../references/web-vitals.md)）                                                                                                                                        | 基準を外れると失敗する                                                                                                                                                                                  |
| D1 のクエリごとの時間と読み書き行数                                                                | GraphQL Analytics API の `d1QueriesAdaptiveGroups`、`wrangler d1 insights`                                                                                                                                                                                       | Cloudflare の分析                                                                                                                                                                                       |
| Cloudflare の使用量と請求                                                                          | 日次点検の [費用の点検](../references/daily-check-cloudflare-cost.md)                                                                                                                                                                                            | 本番の使用量と請求期間                                                                                                                                                                                  |
| テストファイル、import、テストごとの時間                                                           | 各ワークスペースの `vite.config.ts` の `plugins` に masseater.dev の `lapse()` を入れる。`OTEL_EXPORTER_OTLP_ENDPOINT` があるときだけ Vitest の `experimental.openTelemetry` が動く                                                                              | 下の Collector のファイル                                                                                                                                                                               |
| GitHub Actions のジョブとステップの時間                                                            | [otel-cicd-action](../references/ci-telemetry.md)                                                                                                                                                                                                                | 下の Collector のファイル。恒常的な遅れは日次点検の [CI の所要時間](../references/daily-check-ci-duration.md) が見つける                                                                                |
| CI とクラウドセッションのスパンとログ                                                              | 共有の setup アクションが ecosystems の `.github/shared-actions/setup/otelcol.yaml` で OpenTelemetry Collector（`127.0.0.1:4318`）を立てる。クラウドセッションでは SessionStart フックが同じ設定に `.claude/otelcol.yaml` を重ねて立てる                         | `$OTEL_FILES/traces.jsonl` と `logs.jsonl`。クラウドセッションの `OTEL_FILES` は `~/.claude/otel/<セッション ID>`。テストからは `@r_masseater/masseater-utils/vitest-otlp` の `/collector-files` で読む |
| Claude Code のセッション、トークン、ツール呼び出し                                                 | `CLAUDE_CODE_ENABLE_TELEMETRY=1` と `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1`、標準の `OTEL_*` 変数                                                                                                                                                                | 上の Collector                                                                                                                                                                                          |
| エージェントが触れたファイル、読んだスキル、発火したフック                                         | mstyle のテレメトリフック（PostToolUse で貯め、Stop と SessionEnd で送る）                                                                                                                                                                                       | プラグインの `telemetry_url` か `AGENT_TELEMETRY_URL` の送信先。記録が一切出ない仕組みは削除候補にする                                                                                                  |
| スキル、フック、description の施策がセッションの振る舞いを変えたか                                 | [プロンプトの改善を確かめる](verify-prompt.md) の手順。<skill:cogload#skill-reach> の `live` で、前後のプラグインを promptfoo の `anthropic:claude-agent-sdk` に流す                                                                                             | promptfoo の出力 JSON の `namedScores` と、各結果の判定理由                                                                                                                                             |
| Tauri のデスクトップアプリの画面操作、IPC、Rust のコマンド                                         | masseater.dev の `desktop-shell` の `telemetry_plugin()` と `traced_commands`、画面は `desktop-telemetry`                                                                                                                                                        | アプリのログフォルダの `telemetry/traces.jsonl` と `telemetry/logs.jsonl`。64 MiB を超えると次の起動で `traces.1.jsonl` に移る                                                                          |
| モデル呼び出しのトークン数、推定費用、遅延                                                         | AI Gateway の `otel` 設定                                                                                                                                                                                                                                        | OTLP の送り先                                                                                                                                                                                           |
| 送ったスパンが規約どおりか                                                                         | `@r_masseater/masseater-utils/vitest-otlp`（`semconv: true`、Workers は `tailWorker()`）                                                                                                                                                                         | テストが失敗する                                                                                                                                                                                        |
