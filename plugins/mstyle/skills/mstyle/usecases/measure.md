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

1. [計測の手順](../references/measure-hypothesis.md) に従い、数値か型付きの判定で答えが決まる 1 文の問いと、測る前の仮説・採用基準値を書き出す。
2. 下の表から既存の計測手段を選ぶ。足りなければ手書きのタイマーや独自ログを足さず、[計装の選び方](../references/instrument.md) に従って計装する。
3. 測り始める前に、[計測を確かめる](verify-measurement.md) に従って計測が届き、問いに答えられるかを確かめる。
4. 本番か本番と同構成の環境で測る。手元の数値は計装の疎通確認にだけ使う。
5. 改善するときは [改善の手順](../references/improve.md) に従い、変更を 1 つずつ当てて測り直す。
6. 測れなかった観点は推測だと明記し、都合の悪い数値もそのまま出す。
7. 測定条件・実行コマンド・結果をコミットメッセージに書く。

## 返事

問い、測った値、結論を伝え、測れなかった観点を添える。

## 何を、どうやって、どこで測るか

| 何を                                                                     | どうやって                                                                                                                                                                                                                                    | どこに出るか、どう読むか                                                                                                                                                           |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workers のリクエスト、外向き通信、KV・R2・D1・Durable Objects の呼び出し | Alchemy のプロバイダーに `withWorkersTracing()` を渡し、Effect は `@r_masseater/workers-otel/workers-tracing/effect` の `run` か `runner` で動かす（`plover` は組み込み済み。[Cloudflare での測定](../references/cloudflare-measurement.md)） | Workers のトレースとログ、Workers Issues。CI では `@r_masseater/workers-tracing` の `workers-traces --request <url> --expect <span> --wait <seconds>` で読み戻す                   |
| ブラウザの操作、Web Vitals と Worker の処理のつながり                    | OpenTelemetry Browser SDK から、アプリ自身の Worker の `browserSpans` と `browserLogs` へ送る                                                                                                                                                 | Workers Logs。Worker 側スパンの `http.request.header.traceparent` で結ぶ                                                                                                           |
| ページの読み込みと画面遷移の Core Web Vitals                             | `@r_masseater/web-vitals-flow`（[Web Vitals](../references/web-vitals.md)）                                                                                                                                                                   | 基準を外れると失敗する                                                                                                                                                             |
| D1 のクエリごとの時間と読み書き行数                                      | GraphQL Analytics API の `d1QueriesAdaptiveGroups`、`wrangler d1 insights`                                                                                                                                                                    | Cloudflare の分析                                                                                                                                                                  |
| Cloudflare の使用量と請求                                                | [費用の点検](../references/daily-check-cloudflare-cost.md)                                                                                                                                                                                    | 本番の使用量と請求期間                                                                                                                                                             |
| テストファイル、import、テストごとの時間                                 | `vite.config.ts` の `plugins` に `@r_masseater/workers-otel/lapse` の `lapse()` を入れる。`OTEL_EXPORTER_OTLP_ENDPOINT` があるときだけ動く                                                                                                    | 下の Collector のファイル                                                                                                                                                          |
| GitHub Actions のジョブとステップの時間                                  | 共有ワークフロー `finished.yml`（[CI の測定](../references/ci-telemetry.md)）                                                                                                                                                                 | アーティファクト `telemetry-run-<試行回数>` を `work-metrics ci` で読む。恒常的な遅れは [CI の所要時間](../references/daily-check-ci-duration.md) が見つける                       |
| CI とクラウドセッションのスパンとログ                                    | 共有の setup が ecosystems の `.github/shared-actions/setup/otelcol.yaml` で Collector（`127.0.0.1:4318`）を立てる。クラウドセッションでは SessionStart フックが `.claude/hooks/otelcol.yaml` を重ねて立てる                                  | `$OTEL_FILES/traces.jsonl` と `logs.jsonl`（クラウドセッションでは `~/.claude/otel/<セッション ID>`）。テストからは `@r_masseater/workers-otel/vitest-otlp/collector-files` で読む |
| Claude Code のセッション、トークン、ツール呼び出し                       | `CLAUDE_CODE_ENABLE_TELEMETRY=1`、`CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1`、`OTEL_*` 変数                                                                                                                                                      | 上の Collector                                                                                                                                                                     |
| エージェントが触れたファイル、読んだスキル、発火したフック               | mstyle のテレメトリフック（PostToolUse で貯め、Stop と SessionEnd で送る）                                                                                                                                                                    | `telemetry_url` か `AGENT_TELEMETRY_URL` の送信先。記録が一切出ない仕組みは削除候補にする                                                                                          |
| スキル、フック、description の変更がセッションの振る舞いを変えたか       | [プロンプトの改善を確かめる](verify-prompt.md)                                                                                                                                                                                                | promptfoo の出力 JSON の `namedScores` と判定理由                                                                                                                                  |
| Tauri アプリの画面操作、IPC、Rust のコマンド                             | `@r_masseater/desktop-shell` の `telemetry_plugin()` と `traced_commands`、画面は `desktop-telemetry`                                                                                                                                         | ログフォルダの `telemetry/traces.jsonl` と `logs.jsonl`。64 MiB を超えると次の起動で `traces.1.jsonl` に移る                                                                       |
| モデル呼び出しのトークン数、推定費用、遅延                               | AI Gateway の `otel` 設定                                                                                                                                                                                                                     | OTLP の送り先                                                                                                                                                                      |
| 送ったスパンが規約どおりか                                               | `@r_masseater/workers-otel/vitest-otlp`（`semconv: true`、Workers は `tailWorker()`）                                                                                                                                                         | テストが失敗する                                                                                                                                                                   |
