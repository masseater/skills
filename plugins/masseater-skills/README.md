# masseater-skills

masseater のリポジトリで共通に使うエージェントスキルである。

SessionStart フックは、セッションの開始時と再開時、`/clear` の後、およびコンパクション後に、コンテキストに `masseater-style` を読み込む指示だけを追加する。スキル本文やスキルの一覧は追加しない。どのスキルを読み込むかは、各スキルの description によって決まる。

Stop フックは、masseater のリポジトリで差分が残っているとき、終える前に `masseater-style` と照らし合わせるよう 1 回だけ促す。

フックは、スレッドの開始と解決でタスクグラフを書く。スレッドが最初の進捗チェックリストを投稿すると、フックはそのスレッドのタスクを `graph.json` に足し、チェックリストの見出しをタイトル、進行中のステップを `now` にする。スレッドが解決されると、タスクのスレッドがすべて解決された時点でそのタスクを閉じ、最後の報告の 1 行目を `result` にする。プロジェクトファイルの `status-view/graph.json` が無いセッションでは、何もしない。

## 一時的な回避策

`masseater-skills` は、クラウド環境のセットアップスクリプトで、一時的な回避策としてインストールしている（2026-11-28 以降）。本来はマーケットプレイスから追加するが、Claude アプリのバグでできない。毎日動くスケジュールされたタスク「marketplace 導入の確認（毎日）」（スキル `marketplace-install-check`）が、マーケットプレイスから追加できるようになったかを確かめ、できるようになったらマーケットプレイスに戻して、この回避策を外す。

## スキル

持ち主が自分で呼ぶ作業は、名前が `do-` で始まるスキルにしてある。`disable-model-invocation: true` で、モデルが文脈から選ぶことはない。本文は持ち主が毎回チャットに書く依頼文だけで、手段は本体のスキルにある。

<!-- skills:generated -->
| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/masseater-skills:adopt-library-features` | Read the release notes of the library versions masseater repositories use now and rewrite code to use new features that make it more efficient. |  |
| `/masseater-skills:build-explanation` | 読み手が既知の情報を起点とし、次に問われる質問に答える順序で展開する解説を、読み手向けに作成するための手順書。 |  |
| `/masseater-skills:check-ci-duration` | Find CI that has become slow for good, from real GitHub Actions durations on main across all masseater repositories. |  |
| `/masseater-skills:check-cloudflare-cost` | Find designs that raise the Cloudflare bill and metered usage with no cap across all masseater repositories, using production usage as well as code. |  |
| `/masseater-skills:check-monkey-test` | Find crashes, hangs and uncaught errors that only random input exposes, from the daily monkey-test run in masseater.dev, and cover the owner-only sites that CI cannot reach. |  |
| `/masseater-skills:check-private-terms` | Find the owner's non-public affiliations and non-public activities written into public repositories, using a term list kept in the private repository. |  |
| `/masseater-skills:check-repeated-corrections` | Find violations no static check catches in all masseater repositories, so the owner never has to make the same correction twice. |  |
| `/masseater-skills:check-repo-conventions` | Compare every masseater repository with every viewpoint of the repo conventions and propose checks and refactors for what is not detected. |  |
| `/masseater-skills:check-similar-code` | Find similar functions across masseater repositories that should be merged into one abstraction, using fallow similar-code. |  |
| `/masseater-skills:check-skill-rules` | Find rules written in masseater's skills that a msch check could decide mechanically, and ask for the check and for removing the sentences it replaces. |  |
| `/masseater-skills:check-upstream-exits` | Find upstream deviations (overrides, patches, package extensions, Cargo patches) whose exit condition is now met, from the daily msch-exits run in masseater.dev. |  |
| `/masseater-skills:check-upstream-updates` | Find upstreams of reimplemented workspaces that released after the last recorded verdict, from the daily msch-upstream run. |  |
| `/masseater-skills:choose-test-technique` | 変更に適したテスト手法とその実行方法を選択する。 |  |
| `/masseater-skills:choose-ui-component` | 画面要素が使う共有 UI 部品（フィルターチップ、ラベル、見出し、テーブル、入力、ページの枠など）を決める。 |  |
| `/masseater-skills:cloudflare-caution` | Cloudflareの料金を吊り上げるような設計は避け、コストを抑えた形式を選択しよう。 |  |
| `/masseater-skills:compose-music` | 曲やパートを作るとき、既存曲をリファレンスとして分析する（ステム分離、MIDI 化、作曲者の癖、音色）とき、作ったものが意図どおりか音を聴かずに確かめるときに使う。 |  |
| `/masseater-skills:daily-check` | Run the daily audit of every masseater repository by running every skill that declares `daily-check` in its metadata, routing findings to the threads that own them. |  |
| `/masseater-skills:debug-like-a-human` | AIはオーナーと同じ認証パスを通じて、ログイン後の画面やAccessの本番環境にアクセスし、自ら確認を行う。 |  |
| `/masseater-skills:decide-upstream-update` | Decide, for an upstream that released after the recorded verdict, whether to adopt its changes, skip them or change how the workspace follows it. |  |
| `/masseater-skills:desktop-app-quality` | デスクトップアプリの設計、開発、レビューをするときに読む。 |  |
| `/masseater-skills:do-audit [チェック名。例: monkey-test]` | masseater の全リポジトリの日次監査を今すぐ動かす。 | `masseater-skills:daily-check` |
| `/masseater-skills:do-audit-deep` | プロジェクトのスレッド、日次監査の報告、最近マージされた PR を、Opus で全体として見直す統合監査を動かす。 | `masseater-skills:integrated-audit` |
| `/masseater-skills:do-compose [作りたい曲やパートの内容]` | 曲やパートを作る。 | `masseater-skills:compose-music` |
| `/masseater-skills:do-green-main <リポジトリ> [失敗した run の URL]` | 指定したリポジトリの main の verify が赤いとき、緑に戻す。 | `masseater-skills:fix-red-main` |
| `/masseater-skills:do-new-repo-check [リポジトリ]` | プロジェクトの設計で考慮すべき項目が満たされているかを実機で確かめる。 | `masseater-skills:project-checklist` |
| `/masseater-skills:do-npm-auth <やりたい操作とパッケージ名>` | npm の書き込み（新しい名前の確保、Trusted Publisher の登録、deprecate）を、持ち主の 2FA 承認リンクで通す。 | `masseater-skills:npm-web-auth` |
| `/masseater-skills:do-postmortem <PR の URL または番号>` | PR を読み、その修正が事前の計測で防げた、または見つけられたかを調べる。 | `masseater-skills:measure-postmortem` |
| `/masseater-skills:do-reproducible [しくみにしたい手順]` | 手作業や使い捨てのスクリプトで行った手順を、再現できるしくみにする。 | `masseater-skills:make-reproducible` |
| `/masseater-skills:do-setup-project [Project の名前]` | 新しく作った Project に、Instructions と最初の project-overview メモを用意する。 | `masseater-skills:setup-project` |
| `/masseater-skills:do-slim-repo` | 今いるリポジトリ全体を簡素化する。 | `masseater-skills:simplify-repo` |
| `/masseater-skills:do-slog [記事の主題]` | Slog の記事を書く。 | `masseater-skills:slog` |
| `/masseater-skills:do-tidy-memory` | プロジェクトメモリ（MEMORY.md とリンク先のノート）を、持ち主の決まりと理由を落とさずに短く整理する。 | `masseater-skills:memory-tidy` |
| `/masseater-skills:do-tweak [調整したい画面や要素]` | React アプリの見た目を、ブラウザで要素を直接動かして決める。 | `masseater-skills:tweak-visually` |
| `/masseater-skills:do-weekly [週の月曜の日付 YYYY-MM-DD]` | 前の週にこのプロジェクトで何をしたかを洗い出し、watashi の週次の記録として残す。 | `masseater-skills:weekly-review` |
| `/masseater-skills:find-before-build` | ライブラリ、ランタイム、リポジトリに既に存在するものを探し出して利用し、自作はしない。 |  |
| `/masseater-skills:fix-red-main` | Bring the main branch of the repository named in the CI failure request back to a green verify after the CI failure notice arrives, with one fix per failure. |  |
| `/masseater-skills:how-to-use-react` | React 19.3のコンポーネント、ローダー、およびサーバー処理の記述、修正、レビュー時に参照する。 |  |
| `/masseater-skills:human-judgment-line` | AI では今は確かめられず持ち主の判断に残す範囲（人間に任せるライン）を、合意した一覧で決める。 |  |
| `/masseater-skills:humanity-and-humanness` | AIが人間の読み方、考え方、感覚を前提として持つように読む。 |  |
| `/masseater-skills:import-new-medleys` | Add the medleys newly posted to Niconico to med-db, one row per video, without touching rows already registered. |  |
| `/masseater-skills:integrate` | ライブラリや新しい実装手段を導入する際に使用する。 |  |
| `/masseater-skills:integrated-audit` | Review the project's threads, the daily audit report and the recently merged pull requests as a whole on Opus, to find wrong conclusions, partial fixes and conflicts between threads. |  |
| `/masseater-skills:luna-music` | クラウドから SSH で持ち主の Windows PC の LUNA（UA の DAW）につなぎ、セッションにトラック、クリップ、ノートを置き、ステムを書き出すときに使う。 |  |
| `/masseater-skills:make-reproducible` | オーナーが「再現可能なしくみにして」と言ったとき、または一度手作業や使い捨てのスクリプトで行った手順をもう一度行おうとしているときに、どのような仕組みを作るかを選ぶ。 |  |
| `/masseater-skills:marketplace-install-check` | Check whether the masseater-skills plugin can be added from the claude.ai marketplace again, and if so move the cloud environment setup back to it and remove the temporary setup-script install. |  |
| `/masseater-skills:masseater-style` | masseaterのリポジトリで作業する際のエントリーポイント。 |  |
| `/masseater-skills:measure-dont-guess` | 実装や修正を行う前に、仮説をどちらに収束させるかを判断し、実行した上で、その結果のみで判断する。 |  |
| `/masseater-skills:measure-everything` | 何かを構築または修正する前に、どのように測定するかを決めておく。 |  |
| `/masseater-skills:measure-postmortem` | PRを読み、その修正が事前に計測されていれば防げた、あるいは検出できたのではないかと検討する。 |  |
| `/masseater-skills:measure-readiness` | 後になって誰かが引きたいと思う事実が、記録され、呼び出し元に帰属され、保存されているかを監査する。 |  |
| `/masseater-skills:memory-tidy` | Shorten and consolidate the project memory (MEMORY.md and its linked notes) without losing the owner's standing rules or their reasons. |  |
| `/masseater-skills:npm-web-auth` | クラウドのセッションから npm の書き込み（新しい名前の確保、Trusted Publisher の登録、deprecate）を、持ち主の 2FA 承認リンクで通す。 |  |
| `/masseater-skills:project-checklist` | プロジェクトの設計で考慮すべき項目が満たされているか、実機を確認することで判断する。 |  |
| `/masseater-skills:push-idle-threads` | Find every idle unresolved thread of the project, push it to continue or to finish, and make sure finished threads resolve themselves. |  |
| `/masseater-skills:repo-conventions` | masseaterのリポジトリに共通するルール。 |  |
| `/masseater-skills:retrospective` | Review the last day's threads, the owner's corrections and red mains to find problems that happened more than once, and send the coordinator one concrete measure for each. |  |
| `/masseater-skills:scheduled-task-prompt` | Write or revise the instruction text that a scheduled task hands to Claude on every run, naming the information sources to read and the state that holds when the run is done, and leaving the procedure to Claude. |  |
| `/masseater-skills:setup-project` | 新しい claude.ai Project を作ったときに、その Project の Instructions を仕上げ、watashi の最初の project-overview メモを書く。 |  |
| `/masseater-skills:simplify-mechanisms` | Review the skills, repository checks, scheduled tasks, hooks and workflows as a whole, including the measures added recently, and find those that can be deleted, merged or made much simpler without losing what they prevent. |  |
| `/masseater-skills:simplify-repo` | リポジトリ全体を簡素化する。 |  |
| `/masseater-skills:skill-authoring` | Agent Skillsスキル（すなわち `SKILL.md` とそのディレクトリ）の作成、修正、または訂正時に読み込む。 |  |
| `/masseater-skills:slog` | AIがSlogの記事を執筆する際に読む。 |  |
| `/masseater-skills:take-external-requests` | Take the requests the owner queued from outside the project with send_to_claude and pass each one to the coordinator unchanged. |  |
| `/masseater-skills:tweak-visually` | React アプリの見た目（余白、角丸、影、色、文字）を、CSS を手で書かず、ブラウザで要素を選んで動かして決める。 |  |
| `/masseater-skills:vite-plus` | Vite+ の `vp` でインストール、実行、確認、テストを行う。 |  |
| `/masseater-skills:weekly-review` | 前の週（月曜〜日曜、JST）にこの claude.ai プロジェクトで何をしたかを洗い出し、watashi の週次の記録として portal の /weeks に残す。 |  |
| `/masseater-skills:writing` | 文章の執筆や修正時に読む。 |  |
<!-- /skills:generated -->
