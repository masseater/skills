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
| `/masseater-skills:build-explanation` | 人に何かを説明するとき、読み手がすでに知っている事柄から始め、次に抱く疑問へ順に答える形で話を組み立てる手順。 |  |
| `/masseater-skills:choose-test-technique` | 変更内容に合うテスト手法と実行方法を選ぶ。 |  |
| `/masseater-skills:choose-ui-component` | 画面要素で使う共有 UI 部品（フィルターチップ、ラベル、見出し、テーブル、入力、ページの枠など）を選ぶ。 |  |
| `/masseater-skills:cloudflare-caution` | Cloudflare で請求が膨らむ設計を避け、安く済む構成を選ぶ。 |  |
| `/masseater-skills:compose-music` | 曲やパートを作るとき、既存曲をリファレンスとして分析する（ステム分離、MIDI 化、作曲者の癖、音色）とき、作ったものが意図どおりか音を聴かずに確かめるときに使う。 |  |
| `/masseater-skills:daily-check` | このスキルのすべてのユースケースを名前順に走らせて masseater の全リポジトリを日次監査し、検出結果をそれぞれの担当スレッドへ振り分ける。 |  |
| `/masseater-skills:debug-like-a-human` | ログイン後の画面や Access の背後にある本番環境へ、本人と同じ認証経路を通って入り自分で確かめる。 |  |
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
| `/masseater-skills:find-before-build` | 新規の処理、ヘルパー、ラッパー、ツール、外部 API クライアントを書き始める前に、ライブラリ、ランタイム、リポジトリに既存のものがないか探して使い、自作しない。 |  |
| `/masseater-skills:fix-red-main` | CI 失敗通知を受け取ったあと、指定リポジトリの main ブランチを 1 つの失敗につき 1 つの修正で verify が通る緑の状態へ戻す。 |  |
| `/masseater-skills:how-to-use-react` | React 19.3 のコンポーネント、ローダー、サーバー処理を書く・直す・レビューするときに読む。 |  |
| `/masseater-skills:human-judgment-line` | AI では確かめられず持ち主の判断に残す範囲（人間に任せるライン）を、合意済みの一覧で定める。 |  |
| `/masseater-skills:humanity-and-humanness` | 人間がどう読み、どう考え、何を察するかを AI が前提として持つために読む。 |  |
| `/masseater-skills:import-new-medleys` | ニコニコ動画に新しく投稿されたメドレーを、登録済みの行に手を触れず動画 1 本につき 1 行ずつ med-db に追加する。 |  |
| `/masseater-skills:integrate` | ライブラリや新しい実装手段を導入するときに使う。 |  |
| `/masseater-skills:integrated-audit` | プロジェクトの各スレッド、持ち主の発言、赤い main、日次監査の報告、直近マージされた PR を Opus で全体として見直し、誤った結論、片手落ちの修正、スレッド間の競合、2 回以上繰り返された問題を見つける。 |  |
| `/masseater-skills:luna-music` | クラウドから SSH で持ち主の Windows PC 上の LUNA（UA の DAW）へつなぎ、セッションにトラック・クリップ・ノートを置いてステムを書き出すときに使う。 |  |
| `/masseater-skills:make-reproducible` | 持ち主から「再現可能なしくみにして」と言われたとき、または一度手作業や使い捨てスクリプトで行った手順をもう一度行おうとするときに、どの形で仕組み化するか選ぶ。 |  |
| `/masseater-skills:marketplace-install-check` | masseater-skills プラグインを claude.ai のマーケットプレイスから再び追加できるようになったか確かめ、復旧していればクラウド環境の設定を戻して暫定インストールとこの定期確認自体を消す。 |  |
| `/masseater-skills:masseater-style` | masseater のリポジトリで作業するときの入口。 |  |
| `/masseater-skills:measure-dont-guess` | 実装や修正の前に、仮説の白黒をつける測定を決めて実行し、その結果だけで判断する。 |  |
| `/masseater-skills:measure-everything` | 何かを作る前や直す前に、どう測定するか決める。 |  |
| `/masseater-skills:measure-postmortem` | PR を読み、その修正内容を事前の測定で防げたか・検出できたか振り返る。 |  |
| `/masseater-skills:measure-readiness` | 後から調べたくなる事実が漏れなく記録され、呼び出し元と紐づき、十分な期間保持されているかを監査する。 |  |
| `/masseater-skills:memory-tidy` | 持ち主が定めた恒久ルールとその理由を一切落とさずに、プロジェクトメモリ（MEMORY.md とリンク先のノート）を短く統合・整理する。 |  |
| `/masseater-skills:npm-web-auth` | クラウドのセッションから npm への書き込み（新しい名前の確保、Trusted Publisher の登録、deprecate）を持ち主の 2FA 承認リンクで通す。 |  |
| `/masseater-skills:project-checklist` | プロジェクトの設計で検討すべき事項が満たされているかを、実物を確認して判定する。 |  |
| `/masseater-skills:push-idle-threads` | プロジェクト内の未解決で止まっているスレッドをすべて見つけ、続行または完了を促して、終わったスレッドを確実に解決済みにする。 |  |
| `/masseater-skills:repo-conventions` | masseater のリポジトリに共通する決まり。 |  |
| `/masseater-skills:scheduled-task-prompt` | 定期タスクが毎回の実行で Claude に渡す指示文を作成・改訂する。 |  |
| `/masseater-skills:setup-project` | 新しい claude.ai Project を作ったときに、その Project の Instructions を仕上げ、watashi の最初の project-overview メモを書く。 |  |
| `/masseater-skills:simplify-mechanisms` | 直近追加された対策を含め、スキル・リポジトリ検査・定期タスク・フック・ワークフローを全体として見直し、防いでいる問題を損なわずに削除・統合・大幅簡素化できる仕組みを見つける。 |  |
| `/masseater-skills:simplify-repo` | リポジトリ全体を単純にする。 |  |
| `/masseater-skills:skill-authoring` | Agent Skills のスキル（`SKILL.md` と配下のファイル）を作る・直す・減量するときに読む。 |  |
| `/masseater-skills:slog` | AI が Slog の記事を執筆するときに読む。 |  |
| `/masseater-skills:take-external-requests` | プロジェクトの外から send_to_claude でキューに積まれた持ち主の依頼を取り出し、一字一句変えずにコーディネーターへ渡す。 |  |
| `/masseater-skills:tweak-visually` | React アプリの見た目（余白、角丸、影、色、文字）を、CSS を手書きせずブラウザ上で要素を選んで動かしながら決める。 |  |
| `/masseater-skills:update-dependencies` | masseater の全リポジトリで開いている依存更新 PR と宙に浮いた PR をリリース完了まで進め、上がったバージョンの新機能を使うようコードを書き換える。 |  |
| `/masseater-skills:vite-plus` | Vite+ の `vp` でインストール、実行、検査、テストを行う。 |  |
| `/masseater-skills:weekly-review` | 前の週（月曜〜日曜、JST）にこの claude.ai プロジェクトで何をしたかを洗い出し、watashi の週次の記録として portal の /weeks に残す。 |  |
| `/masseater-skills:writing` | 文章を書く・推敲するときに読む。 |  |

<!-- /skills:generated -->
