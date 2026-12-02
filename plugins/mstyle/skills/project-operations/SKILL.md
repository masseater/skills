---
name: project-operations
description: claude.ai Project のスレッドと定期タスクを運用するときに読む。
argument-hint: "[運用の種類と追加の指示]"
---

# project-operations

スレッドは互いの作業内容を確認せずに進行し、停止したスレッドは誰にも気づかれずに未解決のまま残り、各スレッドで適切に見える修正箇所が中途半端なままになったり、全体として矛盾が生じたりする。定期実行のセッションにはタスクが作成された際の会話の記憶がないため、「どこで読むべきか」や「完了した」という定義が欠けたプロンプトでは、毎回勘で実行されることになる。

未解決のスレッドはすべて、作業中、持ち主待ち、起こされる予定のある待ちのどれかにある。持ち主の依頼は一字一句変わらずコーディネーターに届き、スレッドをまたぐ誤りや衝突は担当スレッドへの具体的な指示になり、定期タスクは指示文だけで同じ結果に着地する。

## ルール

自分の担当でない問題を見つけたら、報告で終わらせず、具体的な修正案にして担当のスレッドへ渡す。

担当が決まらない問題や、判断に迷う点は、結論を出さずにコーディネーターへ上げる。

## ユースケース

| ユースケース | 使う場面 |
| --- | --- |
| [`push-idle-threads`](usecases/push-idle-threads.md) | 未解決のまま停止しているすべてのスレッドを特定し、続行または完了させるよう促し、完了したスレッドが解決済みであることを確認する |
| [`take-external-requests`](usecases/take-external-requests.md) | プロジェクトの外から send_to_claude でキューに積まれた持ち主の依頼を取り出し、コーディネーターへ一字一句変えずに渡す |
| [`integrated-audit`](usecases/integrated-audit.md) | すべてのスレッド、持ち主の発言、赤い main、日次監査の報告、直近の PR を Opus で全体として見直し、誤った結論、片手落ちの修正、スレッド間の競合、2 回以上起きた問題を見つける |
| [`operate-owner-pc`](usecases/operate-owner-pc.md) | 持ち主の Windows PC を、クラウドから `ssh win` で、前面ウィンドウを変えずに操作する |
| [`write-scheduled-task-prompt`](usecases/write-scheduled-task-prompt.md) | 定期タスクが毎回の実行で Claude に渡す指示文を作成・改訂する |
