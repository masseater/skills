# mstyle

masseater のリポジトリで共通に使うエージェントスキルである。

## 概念とエントリーポイント

スキルは次の 4 種類に分かれる。

| 種類 | 置き場所 | 中身 | 読まれ方 |
| --- | --- | --- | --- |
| エントリーポイント | `mstyle` スキル | 技術スタックの完成形、自作と借用の境目、どの作業でも要る参照 | SessionStart フックが毎回読ませる |
| 原則 | `principle-` で始まるスキル（1 原則 1 本） | ドメインをまたいで効く判断 1 つと、その理由 | 場面が description に合うとモデルが読む |
| ドメインのスキル | 1 ドメイン 1 本。手順は `usecases/`、詳細は `references/` | そのドメインの基準と、作業ごとの手順 | 場面が description に合うとモデルが読む |
| 持ち主の入口 | `do-` で始まるスキル | 持ち主が打つ依頼文と、行うドメインのスキルへの参照 | 持ち主がスラッシュコマンドで呼んだときだけ |

原則は持ち主だけが変える。原則を編集できるのは、持ち主が `/do-principle` で始めたセッションだけである。原則を変えたコミットには、持ち主の発言を引いた `Owner-Said:` トレーラーを付ける。PreToolUse フックはこのセッションの外での編集とトレーラー付きのコミットを拒否し、msch はトレーラーのない原則の変更を通さない。AI が原則と食い違う事実に気づいたときは、lessons プラグインに記録する。

最初に読むのは常に `mstyle` である。`mstyle` は原則があることだけを示し、一覧は持たない。どの原則とドメインのスキルを読むかは、各スキルの description が決める。

## フック

SessionStart フックは、セッションの開始時と再開時、`/clear` の後、およびコンパクション後に、コンテキストに `mstyle` を読み込む指示だけを追加する。スキル本文やスキルの一覧は追加しない。どのスキルを読み込むかは、各スキルの description によって決まる。

UserPromptSubmit フックは、持ち主が `/do-principle` を打ったセッションを記録し、PreToolUse フックがそのセッションでだけ原則の編集を通す。

Stop フックは、masseater のリポジトリで差分が残っているとき、終える前に `mstyle` と照らし合わせるよう 1 回だけ促す。

PreToolUse フックは、git フックを迂回するツール呼び出しを拒否する。`--no-verify` や `git commit -n`、`core.hooksPath` の書き換え、`HUSKY=0` や `VP_GIT_HOOKS=0` のようなフック管理ツールの停止スイッチ、シェルからのフックファイルの削除や上書き、GitHub API や GitHub の MCP ツールでファイルや ref を直接書く操作が対象である。検出の中心は [block-no-verify](https://github.com/tupe12334/block-no-verify) で、Vite+ のフックとファイルや API の操作はこのプラグインが足している。verify が環境の都合で落ちても迂回はできないので、落ちた原因を直して通す。同じフックは、Workers AI の REST を AI Gateway を通さずに呼ぶコマンドも拒否する。

フックは、スレッドの開始と解決でタスクグラフを書く。スレッドが最初の進捗チェックリストを投稿すると、フックはそのスレッドのタスクを `graph.json` に足し、チェックリストの見出しをタイトル、進行中のステップを `now` にする。スレッドが解決されると、タスクのスレッドがすべて解決された時点でそのタスクを閉じ、最後の報告の 1 行目を `result` にする。プロジェクトファイルの `status-view/graph.json` が無いセッションでは、何もしない。

テレメトリのフックは、送信先の URL が設定されているときだけ動く。設定はプラグインの `telemetry_url` と `telemetry_api_key`、無ければ環境変数 `AGENT_TELEMETRY_URL` と `AGENT_TELEMETRY_API_KEY` から読む。API キーが無いときは Authorization ヘッダーを付けないので、クラウド環境の Network secrets が送信先のホストにヘッダーを足す構成でも動く。使われていないスキル、ファイル、フックを痕跡の無さから見つけるための記録で、中身は送らず、何に触れたかだけを送る。PostToolUse フックは Read、Write、Edit、MultiEdit、NotebookEdit、Bash、Glob、Grep で触れたパスと Skill で読んだスキル名を手元に貯める。Bash はコマンドのうち実在するファイルを指す語だけを拾う。Stop と SessionEnd のフックは、それに加えてトランスクリプトから、提示されたスキルの一覧、読み込まれた指示ファイル、発火したフックのイベントと種類、`<名前>（…）: <スキル名, …>` 形式のスキル提案を取り出す。パスはリポジトリ名とその中の相対パス、プラグイン名とその中の相対パス、それ以外は `~` から始まるパスに直し、触れたリポジトリの HEAD とインストール済みプラグインのコミットを添えて、gzip した JSON 1 つを `PUT <URL>/v1/batches/<session>/<seq>` で送る。送信に失敗したら貯めた分を残し、次のターンで送り直す。

## スキル

スキルは 1 つのドメインごとに 1 本で、手順と詳細は各スキルの usecases と references にある。持ち主が自分で呼ぶ作業は、名前が `do-` で始まる薄い入口スキルにしてある。`disable-model-invocation: true` で、モデルが文脈から選ぶことはない。本文は持ち主が毎回チャットに書く依頼文だけで、手段はドメインのスキルの usecases にある。

<!-- skills:generated -->

| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/mstyle:build-ui [作る画面・調整したい要素]` | アプリの画面を作る・直す・レビューするときに読む。 |  |
| `/mstyle:do-audit [チェック名。例: monkey-test]` | masseater の全リポジトリの日次監査を今すぐ動かす。 | `mstyle:repo-audit` |
| `/mstyle:do-audit-deep` | プロジェクトのスレッド、日次監査の報告、最近マージされた PR を、Opus で全体として見直す統合監査を動かす。 | `mstyle:project-operations` |
| `/mstyle:do-compose [作りたい曲やパートの内容]` | 曲やパートを作る。 | `mstyle:music` |
| `/mstyle:do-green-main <リポジトリ> [失敗した run の URL]` | 指定したリポジトリの main の verify が赤いとき、緑に戻す。 | `mstyle:repo-conventions` |
| `/mstyle:do-new-repo-check [リポジトリ]` | プロジェクトの設計で考慮すべき項目が満たされているかを実機で確かめる。 | `mstyle:repo-conventions` |
| `/mstyle:do-npm-auth <やりたい操作とパッケージ名>` | npm の書き込み（新しい名前の確保、Trusted Publisher の登録、deprecate）を、持ち主の 2FA 承認リンクで通す。 | `mstyle:repo-conventions` |
| `/mstyle:do-postmortem <PR の URL または番号>` | PR を読み、その修正が事前の計測で防げた、または見つけられたかを調べる。 | `mstyle:measure-everything` |
| `/mstyle:do-principle [足したい・直したい原則の考え]` | 原則を持ち主と壁打ちしながら足す・直す・消す。 | `mstyle:skill-authoring` |
| `/mstyle:do-promote [対象のストアや絞り込み]` | メモリのエントリのうち外す条件を満たしたものを、次の置き場所へ移す。 | `mstyle:knowledge-placement` |
| `/mstyle:do-reproducible [しくみにしたい手順]` | 手作業や使い捨てのスクリプトで行った手順を、再現できるしくみにする。 | `mstyle:mstyle` |
| `/mstyle:do-slim-repo` | 今いるリポジトリ全体を簡素化する。 | `mstyle:repo-conventions` |
| `/mstyle:do-slog [記事の主題]` | Slog の記事を書く。 | `mstyle:writing` |
| `/mstyle:do-tweak [調整したい画面や要素]` | React アプリの見た目を、ブラウザで要素を直接動かして決める。 | `mstyle:build-ui` |
| `/mstyle:knowledge-placement [学んだこと、整理の指示、または移行するストア]` | 知識を学んだとき、メモリへ書く前、メモリを整理するとき、持ち主の決定を記録するとき、既存のメモリを移行するときに使う。 |  |
| `/mstyle:measure-everything [測定すべきもの、答えるべき問い、あるいは振り返るべきPR]` | 何かを構築または修正する前に、どのように測定するかを決定する。 |  |
| `/mstyle:mstyle [作業の内容]` | masseater のリポジトリで作業するときの入口。 |  |
| `/mstyle:music [作りたい曲やパートの内容]` | 曲やパートを作るとき、既存曲をリファレンスとして分析する（ステム分離、MIDI 化、作曲者の癖、音色）とき、作ったものが意図どおりか音を聴かずに確かめるとき、クラウドから SSH で LUNA（UA の DAW）へつなぐとき、ニコニコ動画の新着メドレーを med-db に取り込むときに使う。 |  |
| `/mstyle:principle-build-only-for-owner` | masseater のコードやパッケージを設計するとき、後方互換・別名・非推奨期間・第三者向けの汎用化を入れたくなったとき、公開パッケージに破壊的変更を入れるときに読む。 |  |
| `/mstyle:principle-do-everything-at-once` | 作業の範囲を決めるとき、1 回の実行あたりの指摘数・変更数に上限を置きたくなったとき、安全のために段階的な小出しや一部だけの対応を選びかけたときに読む。 |  |
| `/mstyle:principle-measure` | 原因・速さ・費用・要否を決めるとき、「たぶん」「おそらく」で判断を進めそうになったとき、記憶や一般論を根拠にしかけたときに読む。 |  |
| `/mstyle:principle-one-place` | コード・設定・文書・スキルを新しく置くとき、同じものを 2 か所目に書こうとしたとき、写しや同期の仕組みを作りたくなったときに読む。 |  |
| `/mstyle:principle-proceed-without-asking` | 改善や移行を進めてよいか持ち主に確認したくなったとき、持ち主への報告に何を含めるか決めるときに読む。 |  |
| `/mstyle:principle-split-on-facts` | リポジトリ・パッケージ・抽象化・設定を分けたくなったとき、共通処理を `libs/` へ切り出すとき、npm へ公開するとき、リポジトリを分割するときに読む。 |  |
| `/mstyle:principle-write-only-unknowns` | 文書・スキル・コメント・コミットメッセージ・PR 本文など、人間や AI が読む文章を書くとき、理由や背景や観点を書き足したくなったときに読む。 |  |
| `/mstyle:project-operations [運用の種類と追加の指示]` | claude.ai Project のスレッドと定期タスクを運用するときに使う。 |  |
| `/mstyle:repo-audit [チェック名。例: monkey-test]` | masseater の全リポジトリと、それを支える仕組み（スキル・検査・定期タスク・フック・ワークフロー）を監査するときに使う。 |  |
| `/mstyle:repo-conventions [行う作業と対象リポジトリ]` | masseater のリポジトリに共通する決まり。 |  |
| `/mstyle:skill-authoring` | Agent Skills のスキル（`SKILL.md` と配下のファイル）を作る・直す・減量するときに読む。 |  |
| `/mstyle:writing [書きたい文書の種類と主題]` | 人間が読む文章を書く・推敲するときと、人間に判断を仰ぐときに読む。 |  |

<!-- /skills:generated -->
