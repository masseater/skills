---
description: CI の実行時間や失敗を計測・分析するときに読む。
---

# CI の測定

ワークフローの最後に、ほかの全ジョブを `needs` に並べ `if: always()` を付けた `finished` ジョブを置き、ecosystems の共有ワークフロー `finished.yml` を呼ぶ。その `ci-telemetry` ジョブは実行結果とログを GitHub API から読み、1 本のトレースにしてアーティファクト `telemetry-run-<試行回数>` の `ci.jsonl` に残す。トレースには実行・ジョブ・待ち時間・ステップ・composite action 内のステップ・`vp` タスクのスパンが入る。各ステップをラップしない。参照の形と sha は `msch ci` が書く。

集計は masseater.dev の `work-metrics ci` でこのアーティファクトを読む。テストスイートや `web-vitals-flow` のようにステップ自体がテレメトリを送る場合は、共有の setup が立てる Collector へ `OTEL_*` 変数で送る。
