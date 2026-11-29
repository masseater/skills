# masseater-skills

masseater のリポジトリで共通に使うエージェントスキルである。

Stop フックは、masseater のリポジトリで差分が残っているとき、終える前に `masseater-style` と照らし合わせるよう 1 回だけ促す。

フックは、スレッドの開始と解決でタスクグラフを書く。スレッドが最初の進捗チェックリストを投稿すると、フックはそのスレッドのタスクを `graph.json` に足し、チェックリストの見出しをタイトル、進行中のステップを `now` にする。スレッドが解決されると、タスクのスレッドがすべて解決された時点でそのタスクを閉じ、最後の報告の 1 行目を `result` にする。プロジェクトファイルの `status-view/graph.json` が無いセッションでは、何もしない。

## 一時的な回避策

`masseater-skills` は、クラウド環境のセットアップスクリプトで、一時的な回避策としてインストールしている（2026-11-28 以降）。本来はマーケットプレイスから追加するが、Claude アプリのバグでできない。毎日動くスケジュールされたタスク「marketplace 導入の確認（毎日）」（スキル `marketplace-install-check`）が、マーケットプレイスから追加できるようになったかを確かめ、できるようになったらマーケットプレイスに戻して、この回避策を外す。

## コマンド

持ち主が自分で呼ぶ作業は、`commands/` のコマンドにしてある。コマンドは `disable-model-invocation: true` で、モデルが文脈から選ぶことはない。本体の手順はスキルにあり、コマンドは引数の受け口と実行設定だけを持って、`plugin:skill` の名前でスキルを呼ぶ。スキルが同じ名前のコマンドを隠すので、コマンドの名前はスキルと違う名前にする。

| コマンド | 呼ぶスキル |
| --- | --- |
| `/masseater-skills:audit [チェック名]` | `daily-check` |
| `/masseater-skills:audit-deep` | `integrated-audit`（Opus、effort high） |
| `/masseater-skills:green-main <リポジトリ>` | `fix-red-main` |
| `/masseater-skills:tidy-memory` | `memory-tidy` |
| `/masseater-skills:weekly [月曜の日付]` | `weekly-review` |
| `/masseater-skills:slim-repo` | `simplify-repo` |
| `/masseater-skills:new-repo-check [リポジトリ]` | `project-checklist` |
| `/masseater-skills:postmortem <PR>` | `measure-postmortem` |
| `/masseater-skills:reproducible [手順]` | `make-reproducible` |
| `/masseater-skills:tweak [画面や要素]` | `tweak-visually` |
| `/masseater-skills:npm-auth <操作>` | `npm-web-auth` |
| `/masseater-skills:compose [内容]` | `compose-music` |
