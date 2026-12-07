---
description: 計測するとき、性能や費用、Cloudflare の使用量を改善するときに読む。
metadata:
  keywords: 計測, 測って, 遅い, 性能, 費用, コスト, 使用量, テレメトリ, 無料枠
---

# 計測する、性能や費用を改善する

## 基づく原則

- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-estimate-worst-case>
- <skill:mstyle-principles#principle-make-reproducible>
- <skill:mstyle-principles#principle-debug-like-a-human>

## 手順

そのままタスクの一覧に写す。

1. 問いを、数値か型の決まった判定で答えが出る 1 文にする（[計測の手順](../references/measure/usecases/measure.md)）。
2. 仮説、採用する基準値、結論を左右する観点を、測る前に書き出す。
3. 下の表から、対象に合う既存の計測を選ぶ。足りなければ [計装の選び方](../references/measure/usecases/instrument.md) に従って足す。手書きのタイマーや独自ログは足さない。
4. 測る前に、使う計測が届いていて問いに合うかを [計測を確かめる](verify-measurement.md) で確かめる。
5. 本番か、本番と同じ構成の環境で測る。手元の値は計測が動くかの確認にだけ使う。
6. 改善するなら、[改善の手順](../references/measure/usecases/improve.md) に従い、変更を 1 つずつ入れて測り直し、残すかを決める。
7. 測れなかった観点は推測と明記する。都合の悪い値もそのまま出す。
8. 測った条件、コマンド、結果をコミットメッセージに書く。

## 返事

問い、測った値、結論を伝え、測れなかった観点を添える。

## 何を、どうやって、どこで測るか

| 何を                                                                                | どうやって                                                                                                                                                                                                                                                              | どこに出るか、どう読むか                                                                                                                                                                                |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Workers のリクエスト、外向き通信、KV・R2・D1・Durable Objects の呼び出し | Alchemy のプロバイダーに `withWorkersTracing({ destinations })` を渡す。Effect、TanStack Start、Elysia のアプリは `@r_masseater/masseater-utils/workers-tracing` の `run` か `runner` で動かす（[Cloudflare での測定](../references/measure/references/cloudflare.md)） | Workers のトレースとログ、Workers Issues。CI では masseater.dev の `@r_masseater/workers-tracing` の `workers-traces --request <url> --expect <span> --wait <seconds>` で、届くはずのスパンを読み戻す   |
| ブラウザの操作、Web Vitals と Worker の処理のつながり                               | OpenTelemetry Browser SDK から、アプリ自身の Worker の `browserSpans` と `browserLogs` へ送る                                                                                                                                                                           | Workers Logs。Worker 側のスパンの `http.request.header.traceparent` でブラウザのトレースと結ぶ                                                                                                          |
| ページの読み込みと画面遷移の Core Web Vitals                                        | masseater.dev の `@r_masseater/web-vitals-flow`（Lighthouse のユーザーフロー。[Web Vitals](../references/measure/references/web-vitals.md)）                                                                                                                            | 基準を外れると失敗する                                                                                                                                                                                  |
| D1 のクエリごとの時間と読み書き行数                                                 | GraphQL Analytics API の `d1QueriesAdaptiveGroups`、`wrangler d1 insights`                                                                                                                                                                                              | Cloudflare の分析                                                                                                                                                                                       |
| Cloudflare の使用量と請求                                                           | 日次点検の [費用の点検](../references/repo-audit/usecases/daily-check/cloudflare-cost.md)                                                                                                                                                                               | 本番の使用量と請求期間                                                                                                                                                                                  |
| テストファイル、import、テストごとの時間                                            | 各ワークスペースの `vite.config.ts` の `plugins` に masseater.dev の `lapse()` を入れる。`OTEL_EXPORTER_OTLP_ENDPOINT` があるときだけ Vitest の `experimental.openTelemetry` が動く                                                                                     | 下の Collector のファイル                                                                                                                                                                               |
| GitHub Actions のジョブとステップの時間                                             | [otel-cicd-action](../references/measure/references/ci.md)                                                                                                                                                                                                              | 下の Collector のファイル。恒常的な遅れは日次点検の [CI の所要時間](../references/repo-audit/usecases/daily-check/ci-duration.md) が見つける                                                            |
| CI とクラウドセッションのスパンとログ                                               | 共有の setup アクションが ecosystems の `.github/shared-actions/setup/otelcol.yaml` で OpenTelemetry Collector（`127.0.0.1:4318`）を立てる。クラウドセッションでは SessionStart フックが同じ設定に `.claude/otelcol.yaml` を重ねて立てる                                | `$OTEL_FILES/traces.jsonl` と `logs.jsonl`。クラウドセッションの `OTEL_FILES` は `~/.claude/otel/<セッション ID>`。テストからは `@r_masseater/masseater-utils/vitest-otlp` の `/collector-files` で読む |
| Claude Code のセッション、トークン、ツール呼び出し                                  | `CLAUDE_CODE_ENABLE_TELEMETRY=1` と `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1`、標準の `OTEL_*` 変数                                                                                                                                                                       | 上の Collector                                                                                                                                                                                          |
| エージェントが触れたファイル、読んだスキル、発火したフック                          | mstyle のテレメトリフック（PostToolUse で貯め、Stop と SessionEnd で送る）                                                                                                                                                                                              | プラグインの `telemetry_url` か `AGENT_TELEMETRY_URL` の送り先。痕跡の無い仕組みを消す候補にする                                                                                                        |
| スキル、フック、description の施策がセッションの振る舞いを変えたか                  | [プロンプトの改善を確かめる](verify-prompt.md) の手順。<skill:cogload#skill-reach> の `live` で、前後のプラグインを promptfoo の `anthropic:claude-agent-sdk` に流す                                                                                                    | promptfoo の出力 JSON の `namedScores` と、各結果の判定理由                                                                                                                                             |
| Tauri のデスクトップアプリの画面操作、IPC、Rust のコマンド                          | masseater.dev の `desktop-shell` の `telemetry_plugin()` と `traced_commands`、画面は `desktop-telemetry`                                                                                                                                                               | アプリのログフォルダの `telemetry/traces.jsonl` と `telemetry/logs.jsonl`。64 MiB を超えると次の起動で `traces.1.jsonl` に移る                                                                          |
| モデル呼び出しのトークン数、推定費用、遅延                                          | AI Gateway の `otel` 設定                                                                                                                                                                                                                                               | OTLP の送り先                                                                                                                                                                                           |
| 送ったスパンが規約どおりか                                                          | `@r_masseater/masseater-utils/vitest-otlp`（`semconv: true`、Workers は `tailWorker()`）                                                                                                                                                                                | テストが失敗する                                                                                                                                                                                        |
