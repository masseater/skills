---
description: 機能を作り始める前に、AI が自力でデバッグできる計装を整えるときに読む。
---

# 計装

機能の開発を始める前に、AI が自力でデバッグできる仕組みを整える。揃えるのは、再現手段・ログとスパン・それらを読む経路の 3 つである。

時間や費用がかかる処理はすべてスパンにする。外部 API やモデルへのリクエスト、子プロセス、ファイル入出力がこれに当たる。

Cloudflare Workers では `@r_masseater/masseater-utils/workers-tracing` で、Workers のトレースに出力する。出すのは、Effect のスパン・TanStack Start のリクエストとサーバー関数・Elysia のルートである。

Workers 以外のプロセスは `OtlpTracer.layerFromConfig` で出力する。Effect は `OTEL_TRACES_EXPORTER=otlp` と `OTEL_EXPORTER_OTLP_ENDPOINT` の両方が設定されているときだけ送信する。

コードが実際に出したスパン・メトリクス・ログをテストで確かめるときは、`@r_masseater/masseater-utils/vitest-otlp` でテストファイルごとに OTLP レシーバーを立てる。

スパンは時間がかかっている処理そのものに仕込む。計測のためだけにコマンドやプロセスを包まないこと。

すべての GitHub Actions ワークフローの末尾に、ci-telemetry アクションを動かすジョブを置く。

## Web Vitals

Web Vitals（LCP・INP・CLS・FCP・TTFB・TBT）は、`tools/web-vitals` で `vp run measure <URL>...` を実行して測る。`tools/web-vitals` には `@r_masseater/web-vitals-flow` が入っている。各 URL の読み込みと、ページ内の同一オリジンリンクを押した遷移を、Lighthouse のユーザーフローで 5 回測る。回ごとに `flow-<run>.html` と `flow-<run>.json` を `report/` に書き出す。各ステップの中央値で LCP・INP・CLS のいずれかが Lighthouse の合格ライン（0.9）に届かなければ失敗する。

`main` の verify はデプロイ後に `vars.ZAP_TARGET_URL` で本番環境を測り、レポートを Actions のアーティファクトに残す。

クラウドセッションでは `--chrome-flags="--no-sandbox --proxy-server=$HTTPS_PROXY"` を付ける。Chrome のパスはセッション開始フックが `CHROME_PATH` で渡す。
