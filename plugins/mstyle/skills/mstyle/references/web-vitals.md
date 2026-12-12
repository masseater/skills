---
description: Web Vitals の測定方法と手順を確認するときに読む。
---

# Web Vitals の測定

コマンドとフラグ、合否の決まり方は `measure-web-vitals` スキル（`@r_masseater/web-vitals-flow`）に従う。

- デプロイ後のジョブから、デプロイ済みの本番 URL に対して実行する。CI ランナーの CPU 性能はばらつきが大きく単発の実行では測定にならないため、回数（既定 5 回）を減らさない。
- `--report-dir` に出る `flow-<run>.html` と `flow-<run>.json` は CI アーティファクトとして保存する。
- プロキシ配下では `--chrome-flags` に `--proxy-server=$HTTPS_PROXY` も渡す。
- `OTEL_TRACES_EXPORTER=otlp` とエンドポイントがあれば `web-vitals.*` のスパン（`flow`・`load`・`transition`・`audit`・`judge`）が出る。合格ラインを割った指標は `web-vitals.judge` の `failures` に並び、エラースパンになる。
- ラボ測定はフィールドデータの代わりにならない。実際の訪問者の体験は、Cloudflare Web Analytics など配信基盤側のアナリティクスで確かめる。
