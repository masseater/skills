# masseater-skills

masseater のリポジトリで共通に使うエージェントスキルである。

Stop フックは、masseater のリポジトリで差分が残っているとき、終える前に `masseater-style` と照らし合わせるよう 1 回だけ促す。

フックは、スレッドの開始と解決でタスクグラフを書く。スレッドが最初の進捗チェックリストを投稿すると、フックはそのスレッドのタスクを `graph.json` に足し、チェックリストの見出しをタイトル、進行中のステップを `now` にする。スレッドが解決されると、タスクのスレッドがすべて解決された時点でそのタスクを閉じ、最後の報告の 1 行目を `result` にする。プロジェクトファイルの `status-view/graph.json` が無いセッションでは、何もしない。

## 一時的な回避策

`masseater-skills` は、クラウド環境のセットアップスクリプトで、一時的な回避策としてインストールしている（2026-11-28 以降）。本来はマーケットプレイスから追加するが、Claude アプリのバグでできない。毎日動くスケジュールされたタスク「marketplace 導入の確認（毎日）」（スキル `marketplace-install-check`）が、マーケットプレイスから追加できるようになったかを確かめ、できるようになったらマーケットプレイスに戻して、この回避策を外す。

## 持ち主が呼ぶスキル

持ち主が自分で呼ぶ作業は、名前が `do-` で始まるスキルにしてある。`disable-model-invocation: true` で、モデルが文脈から選ぶことはない。本文は持ち主が毎回チャットに書く依頼文だけで、手段は本体のスキルにある。

| 呼び出し | 本体のスキル |
| --- | --- |
| `/masseater-skills:do-audit [チェック名]` | `daily-check` |
| `/masseater-skills:do-audit-deep` | `integrated-audit`（Opus、effort high） |
| `/masseater-skills:do-green-main <リポジトリ>` | `fix-red-main` |
| `/masseater-skills:do-tidy-memory` | `memory-tidy` |
| `/masseater-skills:do-weekly [月曜の日付]` | `weekly-review` |
| `/masseater-skills:do-setup-project [Project の名前]` | `setup-project` |
| `/masseater-skills:do-slim-repo` | `simplify-repo` |
| `/masseater-skills:do-new-repo-check [リポジトリ]` | `project-checklist` |
| `/masseater-skills:do-postmortem <PR>` | `measure-postmortem` |
| `/masseater-skills:do-reproducible [手順]` | `make-reproducible` |
| `/masseater-skills:do-tweak [画面や要素]` | `tweak-visually` |
| `/masseater-skills:do-npm-auth <操作>` | `npm-web-auth` |
| `/masseater-skills:do-compose [内容]` | `compose-music` |
| `/masseater-skills:do-slog [主題]` | `slog` |
