---
description: システムの振る舞いや品質を測定する観点を整理するときに読む。
---

# 測定する観点

ここでの上限値は調査時点の確認値である。値は変わりうるため、判断の根拠とする前にリンク先の公式ページで確かめ直す。

下す判断に対応する行の観点をすべて取り上げ、それぞれ実測するか、影響しない理由と根拠の測定値を記録する。

| 判断                                               | 観点                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| リポジトリ、パッケージ、アプリの分割や統合         | 時間、メモリ、ストレージ、キャッシュ、ネットワーク、失敗率、変更頻度、認知負荷 |
| CI を速くする                                      | 時間、キャッシュ、ネットワーク、メモリ、ストレージ、失敗率、コスト             |
| コストを下げる                                     | コストとそれを決める使用量、ネットワーク、ストレージ                           |
| アプリやページを速くする                           | 時間、メモリ、ネットワーク、ストレージ、失敗率                                 |
| 依存やツールを選ぶ                                 | 時間、メモリ、ストレージ、ネットワーク、失敗率、変更頻度、認知負荷             |
| クラウドセッション、フック、コマンドの動作を変える | 時間、メモリ、ストレージ、ネットワーク、失敗率                                 |

時間とコストは選択肢どうしで比較する。一方、メモリやストレージ、キャッシュ、ネットワークには上限があり、超えると遅くなるだけでなく失敗や追い出しが起きるため、上限値と突き合わせて余裕幅も記録しておく。

## 時間

合計時間だけでなく内訳を測る。

CI は `work-metrics ci --repo <owner/name> --days <n> --out <dir>` で集計できる。待ち時間（queued）と、ジョブやステップ、composite action、`vp` タスクごとの所要時間が出る。

ローカルのコマンドは `lap <name> -- <command>` で実行し、`work-metrics spans --dir ~/.cache/lap/<run>` で読む。

テストでは約 11% の実行時間増を避けるため、`lapse()` が Collector の待ち受け中だけ Vitest のスパンを有効化する。

PR の作成からマージまでは `work-metrics pull-requests` を使い、キュー待ち、CI、再実行、マージキューからの除外に分けて集計する。

本番環境ではサーバー側を Workers tracing、ページ側を `web-vitals-flow` で測る。

クラウドセッションではフォアグラウンドコマンドの待機時間が既定 2 分・最大 10 分で、約 5 分を超えるセットアップスクリプトはキャッシュされない（[クラウド環境](https://web.archive.org/web/20261205152555/https://code.claude.com/docs/en/cloud-environments)）。

## メモリ

コマンド実行中のマシン全体のピーク使用量を測る。`lap` や CI のセットアップアクションが起動する Collector が、5 秒ごとの `system.memory.usage` をトレース横の `metrics.jsonl` に記録する。これを `@r_masseater/masseater-utils/vitest-otlp/collector-files` の `metricsInFile` で読む。

クラウドセッションのメモリは約 16 GB であり、それを数 GB 超えるタスクは VM ごと止められることがある（[クラウド環境](https://web.archive.org/web/20261205152555/https://code.claude.com/docs/en/cloud-environments)）。

公開リポジトリ向け GitHub ホスト型ランナーは 4 vCPU・16 GB RAM・14 GB SSD で、プライベートリポジトリ向けはこれより小さい（[ランナーの表](https://web.archive.org/web/20261204024316/https://docs.github.com/en/actions/reference/runners/github-hosted-runners)）。

Worker の isolate 上限は 128 MB で、超過したリクエストはエラー 1102 で終了する（[Workers の制限](https://web.archive.org/web/20261205120230/https://developers.cloudflare.com/workers/platform/limits/)）。

## ストレージ

チェックアウト、依存ストア、ビルド出力、キャッシュなど作業で増える容量を測る。クラウドセッションの `df` ではセッション単位の割り当てが分からないため、コマンド実行の前後で各ディレクトリに `du -sh` を掛けること。

コマンド実行中のディスク推移は、同じ `metrics.jsonl` にあるマウントポイント別の `system.filesystem.usage` と `system.filesystem.utilization` から読む。

クラウドセッションのディスク容量は約 30 GB である（[クラウド環境](https://web.archive.org/web/20261205152555/https://code.claude.com/docs/en/cloud-environments)）。

GitHub ホスト型ランナーの SSD は 14 GB である（[ランナーの表](https://web.archive.org/web/20261204024316/https://docs.github.com/en/actions/reference/runners/github-hosted-runners)）。

## キャッシュ

容量は何が追い出されるかを決め、ヒット率は何を節約できるかを決めるため、容量とヒット率は分けて測る。

Actions のキャッシュは `gh cache list --json key,ref,sizeInBytes,lastAccessedAt` で測る。`GET /repos/{owner}/{repo}/actions/cache/usage` の `active_caches_size_in_bytes` でも測れるが、反映が約 5 分遅れる（[REST API](https://web.archive.org/web/20261118211242/https://docs.github.com/en/rest/actions/cache)）。

Vite Task のキャッシュは `vp run --last-details` でタスクごとのヒット・ミスと変化した入力を確認する。

復元・保存ステップの所要時間は `work-metrics ci` から取る。

Actions キャッシュの無料枠はリポジトリあたり 10 GB・保持期間 7 日で、超えると古いエントリから追い出される。上限を引き上げると 1 GiB あたり月 0.07 ドルかかる（[変更履歴](https://web.archive.org/web/20261124130026/https://github.blog/changelog/2025-11-20-github-actions-cache-size-can-now-exceed-10-gb-per-repository/)）。

## ネットワーク

実行ごとの送受信バイト数とリクエスト数に加え、インストールやキャッシュ復元といったダウンロード系ステップの所要時間（`work-metrics ci`）を測る。

コマンド実行中におけるマシン全体の送受信バイト数は、同じ `metrics.jsonl` の `system.network.io` から取れる。

Node.js プロセスの外向きリクエストは OpenTelemetry のゼロコード計装、Worker のサブリクエストは Workers tracing で取る。

クラウドセッションからはネットワークポリシーで許可されたホストにしか到達できない（[クラウド環境](https://web.archive.org/web/20261205152555/https://code.claude.com/docs/en/cloud-environments)）。

Paid プランの Worker は 1 リクエストあたり最大 10,000 件のサブリクエストを発行できる（[Workers の制限](https://web.archive.org/web/20261205120230/https://developers.cloudflare.com/workers/platform/limits/)）。

## コスト

リクエスト数、書き込み行数、トークン数、ランナー稼働分数など課金対象の使用量を測り、単価を掛ける。実測した使用量から想定規模への外挿もできる。

Cloudflare の使用量は `work-metrics cloudflare --days <n>` でリソース・メーター別に出す。

モデルの利用分は AI Gateway の OpenTelemetry エクスポートから呼び出しごとのトークン数と推定コストを取る。Claude Code セッションが出す `claude_code.cost.usage` は `work-metrics claude --dir <dir>` でセッション別のトークン数・コスト・ツール失敗数に集計する。

従量課金を増やす機能は Workers Paid プランの込み枠内に収め、1 日 0.10 ドルを超える場合は持ち主の承認を取る。

## 失敗率

1 回の実行だけでは不安定さを見抜けないため、複数回の実行にわたって失敗率を測り、ジョブやステップ、依存、ツールのどこに起因するか切り分ける。

失敗やキャンセルを含む CI 実行は `work-metrics ci`、チェックの再実行やマージキューからの除外は `work-metrics pull-requests` で見る。

Claude の API エラーとツール失敗は `work-metrics claude --dir <dir>` で見る。

本番環境では Workers Issues に未捕捉例外・5xx レスポンス・エラーログが集約される。

## 変更頻度

対象パスに `git log --since=<date> --name-only` を掛け、どの頻度でどのファイル群が一緒に変わるかを測り、複数リポジトリにまたがる PR 件数も数える。

他変更の巻き添えで生じる変更は、`work-metrics pull-requests` のブランチ更新数やマージキュー除外数に現れる。

依存パッケージはリリース履歴から更新頻度と破壊的変更の有無を読む。

## 認知負荷

持ち主が読む量、覚えておく量、手で打つ量、決める量を測る。具体的には、タスクあたり持ち主へ出したメッセージとカードの数、1 つの変更で同時に直さなければならない箇所数、手打ちコマンド数を数える。

印象で見積もらず、スレッド履歴と差分から実数を数えること。
