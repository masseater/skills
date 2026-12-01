# masseater-skills

masseater のリポジトリで共通に使うエージェントスキルである。

SessionStart フックは、セッションの開始時と再開時、`/clear` の後、およびコンパクション後に、コンテキストに `masseater-style` を読み込む指示だけを追加する。スキル本文やスキルの一覧は追加しない。どのスキルを読み込むかは、各スキルの description によって決まる。

Stop フックは、masseater のリポジトリで差分が残っているとき、終える前に `masseater-style` と照らし合わせるよう 1 回だけ促す。

フックは、スレッドの開始と解決でタスクグラフを書く。スレッドが最初の進捗チェックリストを投稿すると、フックはそのスレッドのタスクを `graph.json` に足し、チェックリストの見出しをタイトル、進行中のステップを `now` にする。スレッドが解決されると、タスクのスレッドがすべて解決された時点でそのタスクを閉じ、最後の報告の 1 行目を `result` にする。プロジェクトファイルの `status-view/graph.json` が無いセッションでは、何もしない。

## スキル

スキルは 1 つのドメインごとに 1 本で、手順と詳細は各スキルの usecases と references にある。手で呼ぶときは `/masseater-skills:<スキル名>` に続けて引数を渡す。

<!-- skills:generated -->

| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/masseater-skills:build-ui [作る画面・調整したい要素]` | アプリの画面を作る・直す・レビューするときに読む。 |  |
| `/masseater-skills:masseater-style [作業の内容]` | masseater のリポジトリで作業するときの入口。 |  |
| `/masseater-skills:measure-everything [測定すべきもの、答えるべき問い、あるいは振り返るべきPR]` | 何かを構築または修正する前に、どのように測定するかを決定する。 |  |
| `/masseater-skills:music [作りたい曲やパートの内容]` | 曲やパートを作るとき、既存曲をリファレンスとして分析する（ステム分離、MIDI 化、作曲者の癖、音色）とき、作ったものが意図どおりか音を聴かずに確かめるとき、クラウドから SSH で LUNA（UA の DAW）へつなぐとき、ニコニコ動画の新着メドレーを med-db に取り込むときに使う。 |  |
| `/masseater-skills:project-memory [Project 名、整理の指示、または週の月曜の日付 YYYY-MM-DD]` | claude.ai Project のメモリと記録を扱うときに使う。 |  |
| `/masseater-skills:project-operations [運用の種類と追加の指示]` | claude.ai Project のスレッドと定期タスクを運用するときに使う。 |  |
| `/masseater-skills:repo-audit [チェック名。例: monkey-test]` | masseater の全リポジトリと、それを支える仕組み（スキル・検査・定期タスク・フック・ワークフロー）を監査するときに使う。 |  |
| `/masseater-skills:repo-conventions [行う作業と対象リポジトリ]` | masseater のリポジトリに共通する決まり。 |  |
| `/masseater-skills:skill-authoring` | Agent Skills のスキル（`SKILL.md` と配下のファイル）を作る・直す・減量するときに読む。 |  |
| `/masseater-skills:writing [書きたい文書の種類と主題]` | 人間が読む文章を書く・推敲するときと、人間に判断を仰ぐときに読む。 |  |

<!-- /skills:generated -->
