# mstyle

masseater のリポジトリで共通に使うエージェントスキルである。

## 概念とエントリーポイント

スキルは次の 4 種類に分かれる。1 行程度の依頼文は持ち主がその場で書くので、入口スキルにしない。

| 種類 | 置き場所 | 中身 | 読まれ方 |
| --- | --- | --- | --- |
| エントリーポイント | `mstyle` スキル | 技術スタックの完成形、自作と借用の境目、どの作業でも要る参照 | SessionStart フックが毎回読ませる |
| 原則 | `principle-` で始まるスキル（1 原則 1 本） | ドメインをまたいで効く判断 1 つと、その理由 | 場面が description に合うとモデルが読む |
| ドメインのスキル | 1 ドメイン 1 本。手順は `usecases/`、詳細は `references/` | そのドメインの基準と、作業ごとの手順 | 場面が description に合うとモデルが読む |
| 持ち主の入口 | `do-` で始まるスキル | 持ち主が打ったことでフックが動きを変える入口と、行うドメインのスキルへの参照 | 持ち主がスラッシュコマンドで呼んだときだけ |

原則は持ち主だけが変える。原則を編集できるのは、持ち主が `/do-principle` で始めたセッションだけである。原則を変えたコミットには、持ち主の発言を引いた `Owner-Said:` トレーラーを付ける。PreToolUse フックはこのセッションの外での編集とトレーラー付きのコミットを拒否し、msch はトレーラーのない原則の変更を通さない。1 つのライブラリにだけ効く原則は、そのライブラリのルートの `PRINCIPLE.md` に置き、同じ守り方をする。AI が原則と食い違う事実に気づいたときは、lessons プラグインに記録する。

最初に読むのは常に `mstyle` である。`mstyle` は原則があることだけを示し、一覧は持たない。どの原則とドメインのスキルを読むかは、各スキルの description が決める。

## フック

SessionStart フックは、セッションの開始時と再開時、`/clear` の後、およびコンパクション後に、コンテキストに `mstyle` を読み込む指示だけを追加する。スキル本文やスキルの一覧は追加しない。どのスキルを読み込むかは、各スキルの description によって決まる。

UserPromptSubmit フックは、持ち主が `/do-principle` を打ったセッションを記録し、PreToolUse フックがそのセッションでだけ原則の編集を通す。

PostToolUse フックは、セッションの中で初めてライブラリのファイルを読むか変えたとき、そのファイルから上へたどってリポジトリのルートまでに `PRINCIPLE.md` があれば、それを読むよう 1 回だけ指示する。

Stop フックは、masseater のリポジトリで差分が残っているとき、終える前に `mstyle` と照らし合わせるよう 1 回だけ促す。

PreToolUse フックは、git フックを迂回するツール呼び出しを拒否する。`--no-verify` や `git commit -n`、`core.hooksPath` の書き換え、`HUSKY=0` や `VP_GIT_HOOKS=0` のようなフック管理ツールの停止スイッチ、シェルからのフックファイルの削除や上書き、GitHub API や GitHub の MCP ツールでファイルや ref を直接書く操作が対象である。検出の中心は [block-no-verify](https://github.com/tupe12334/block-no-verify) で、Vite+ のフックとファイルや API の操作はこのプラグインが足している。verify が環境の都合で落ちても迂回はできないので、落ちた原因を直して通す。同じフックは、Workers AI の REST を AI Gateway を通さずに呼ぶコマンドも拒否する。

フックは、スレッドの開始と解決でタスクグラフを書く。スレッドが最初の進捗チェックリストを投稿すると、フックはそのスレッドのタスクを `graph.json` に足し、チェックリストの見出しをタイトル、進行中のステップを `now` にする。スレッドが解決されると、タスクのスレッドがすべて解決された時点でそのタスクを閉じ、最後の報告の 1 行目を `result` にする。プロジェクトファイルの `status-view/graph.json` が無いセッションでは、何もしない。

テレメトリのフックは、送信先の URL が設定されているときだけ動く。設定はプラグインの `telemetry_url` と `telemetry_api_key`、無ければ環境変数 `AGENT_TELEMETRY_URL` と `AGENT_TELEMETRY_API_KEY` から読む。API キーが無いときは Authorization ヘッダーを付けないので、クラウド環境の Network secrets が送信先のホストにヘッダーを足す構成でも動く。使われていないスキル、ファイル、フックを痕跡の無さから見つけるための記録で、中身は送らず、何に触れたかだけを送る。PostToolUse フックは Read、Write、Edit、MultiEdit、NotebookEdit、Bash、Glob、Grep で触れたパスと Skill で読んだスキル名を手元に貯める。Bash はコマンドのうち実在するファイルを指す語だけを拾う。Stop と SessionEnd のフックは、それに加えてトランスクリプトから、提示されたスキルの一覧、読み込まれた指示ファイル、発火したフックのイベントと種類、`<名前>（…）: <スキル名, …>` 形式のスキル提案を取り出す。パスはリポジトリ名とその中の相対パス、プラグイン名とその中の相対パス、それ以外は `~` から始まるパスに直し、触れたリポジトリの HEAD とインストール済みプラグインのコミットを添えて、gzip した JSON 1 つを `PUT <URL>/v1/batches/<session>/<seq>` で送る。送信に失敗したら貯めた分を残し、次のターンで送り直す。

## スキル

スキルは 1 つのドメインごとに 1 本で、手順と詳細は各スキルの usecases と references にある。1 行程度の依頼文で済む作業に入口スキルは置かない。`do-` で始まるスキルは、持ち主が打ったことをフックが見て動きを変えるものだけである。

<!-- skills:generated -->

| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/mstyle:build-ui [作る画面・調整したい要素]` | アプリの画面を作る・直す・レビューするときに読む。 |  |
| `/mstyle:do-principle [足したい・直したい原則の考え]` | 原則を持ち主と壁打ちしながら足す・直す・消す。 | `mstyle:principle-skill-authoring` |
| `/mstyle:mstyle [作業の内容]` | masseater のリポジトリで作業を始めるときに最初に読む入口。 |  |
| `/mstyle:music [作りたい曲やパートの内容]` | 曲やパートを作る・分析する・確かめるときに読む。 |  |
| `/mstyle:principle-build-only-for-owner` | 後方互換や第三者向けの汎用化を入れたくなったときに読む。 |  |
| `/mstyle:principle-debug-like-a-human` | ログインや Access の背後を確かめられないと止まりそうになったときに読む。 |  |
| `/mstyle:principle-do-everything-at-once` | 作業を小分けにしたり、上限を置いたりしたくなったときに読む。 |  |
| `/mstyle:principle-find-before-build` | 新しい処理・ヘルパー・ラッパー・ツール・クライアントを書き始める前に読む。 |  |
| `/mstyle:principle-knowledge-placement [学んだこと、整理の指示、または移行するストア]` | 学んだことや持ち主の決定をどこに置くか決めるときに読む。 |  |
| `/mstyle:principle-make-reproducible` | 手作業や使い捨てのスクリプトで済ませた手順を、しくみにするときに読む。 |  |
| `/mstyle:principle-measure [測定すべきもの、答えるべき問い、あるいは振り返るべきPR]` | 推測で決めそうになったとき、何かを作る・直す前にどう測るかを決めるときに読む。 |  |
| `/mstyle:principle-naming` | プロダクトや概念に新しい名前を付けるときに読む。 |  |
| `/mstyle:principle-one-place` | 同じものを 2 か所目に置きたくなったときに読む。 |  |
| `/mstyle:principle-proceed-without-asking` | 持ち主に確認を取りたくなったときに読む。 |  |
| `/mstyle:principle-repo-audit [チェック名。例: monkey-test]` | masseater の全リポジトリと、それを支える仕組みを監査するときに読む。 |  |
| `/mstyle:principle-repo-conventions [行う作業と対象リポジトリ]` | masseater のリポジトリに共通する開発の決まり。 |  |
| `/mstyle:principle-skill-authoring` | スキルを作る・直す・減量するときに読む。 |  |
| `/mstyle:principle-split-on-facts` | 何かを分けたくなったときに読む。 |  |
| `/mstyle:principle-write-only-unknowns` | 文章を書くときに読む。 |  |
| `/mstyle:project-operations [運用の種類と追加の指示]` | claude.ai Project のスレッドと定期タスクを運用するときに読む。 |  |
| `/mstyle:writing [書きたい文書の種類と主題]` | 人間が読む文章を書く・直すときに読む。 |  |

<!-- /skills:generated -->
