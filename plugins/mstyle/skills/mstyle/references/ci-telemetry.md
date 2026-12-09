---
description: CI の実行時間や失敗を計測・分析するときに読む。
---

# CI の測定

すべてのワークフローを [otel-cicd-action](https://github.com/corentinmusard/otel-cicd-action) でトレースとして送信する。ジョブとステップが子スパンになり、完了後に GitHub API から実行結果を読み取る仕組みのため、各ステップをラップする必要はない。

ほかの全ジョブを `needs` に指定した最終ジョブとして置き、失敗やキャンセル時も記録されるよう `always()` を付ける。権限は `actions: read` だけにする。

エンドポイントはリポジトリ変数 `OTEL_EXPORTER_OTLP_ENDPOINT`、ヘッダーはシークレット `OTEL_EXPORTER_OTLP_HEADERS` で渡す。フォーク先や新規リポジトリでも CI が落ちないよう、変数が未設定ならジョブをスキップさせる。アクションはコミット SHA でピン留めすること（下の例は v4.2.0）。

```yaml
ci-telemetry:
  needs: [verify, deploy]
  if: always() && vars.OTEL_EXPORTER_OTLP_ENDPOINT != ''
  runs-on: ubuntu-latest
  permissions:
    actions: read
  steps:
    - uses: corentinmusard/otel-cicd-action@4826b79d63662fa91657272e7711420cb6aea543
      with:
        otlpEndpoint: ${{ vars.OTEL_EXPORTER_OTLP_ENDPOINT }}
        otlpHeaders: ${{ secrets.OTEL_EXPORTER_OTLP_HEADERS }}
        otelServiceName: ${{ github.repository }}
        githubToken: ${{ github.token }}
```

テストスイートや `web-vitals-flow` のようにステップ自体が OpenTelemetry のテレメトリを送る場合は、同じ `OTEL_*` 変数を渡してワークフローのトレースと並べて記録する。
