---
description: Web Vitals の測定方法と手順を確認するときに読む。
---

# Web Vitals の測定

`web-vitals-flow` は [Lighthouse ユーザーフロー](https://github.com/GoogleChrome/lighthouse/blob/86849fcf957ccc2765c5dc16aff306920b545f7f/docs/user-flows.md)で Chrome を動かす。対象 URL ごとにナビゲーションを記録したあと、元のページへ戻って同一オリジンリンクのクリック遷移を timespan モードで記録する。Lighthouse では timespan モードでしか INP を測れないため、このリンク遷移から INP を得る。

```sh
vp dlx @r_masseater/web-vitals-flow https://example.com/
```

デプロイ後ジョブから、デプロイ済みの本番 URL に対して実行する。

CI ランナーの CPU 性能はばらつきが大きく単発の実行では測定にならないため、Lighthouse の[ばらつき対策ガイド](https://github.com/GoogleChrome/lighthouse/blob/86849fcf957ccc2765c5dc16aff306920b545f7f/docs/variability.md)にならい、既定で 5 回走らせて各ステップの中央値で合否を判定する。

いずれかのステップで LCP・INP・CLS のスコア中央値が Lighthouse の合格ラインである 0.9 を下回るとコマンドが失敗する。FCP・TTFB・TBT も表示されるが、合否判定には使われない。

実行ごとに `--report-dir`（既定は `report`）へ `flow-<run>.html` と `flow-<run>.json` が出力されるため、CI アーティファクトとして保存しておく。

サンドボックス化されたコンテナ内では `--chrome-flags="--no-sandbox"` などのフラグを渡し、プロキシ配下ではさらに `--proxy-server=$HTTPS_PROXY` を渡す。Chrome が見つからない環境では `CHROME_PATH` を指定する。

`OTEL_TRACES_EXPORTER=otlp` とエンドポイントが設定されていれば、`web-vitals.*` のスパンが出力される。出力されるのは `flow`・`load`・`transition` と `audit`・`judge` の 5 つである。合格ラインを割った指標があると `web-vitals.judge` の `failures` に列挙され、エラースパンになる。

ラボ測定はフィールドデータの代わりにはならない。実際の訪問者の体験は、Cloudflare Web Analytics など配信基盤側のアナリティクスで確認する。
