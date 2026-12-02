# GitHub Actions ワークフローの規則

## アクション参照と認証

- **共有アクションと固有セットアップ**：共通ステップは各リポジトリに書き写さず、`masseater/ecosystems` の複合アクションを `masseater/ecosystems/actions/<名前>@<sha>` で参照する（SHA は Renovate が更新する）。リポジトリ固有のツール（Go、weaver、apt パッケージ等）は `.github/actions/setup` に置き、ジョブから `$/.github/actions/setup` で呼ぶ（`fu4` が `$/` を解釈するため追加設定は不要）。
- **クレデンシャルブローカー**：Cloudflare と Claude のトークンは GitHub Secrets に置かず、`credentials.masseater.dev` から `credentials` アクションで受け取る。ボットがブランチへ push するワークフロー（`autofix`、`update-branches`）もブローカー発行の GitHub App トークンを使う（`GITHUB_TOKEN` を使うと `pull_request` の `up-to-date` が `action_required` で止まるため。新規追加時は `masseater.dev` の `credential-grants.ts` 内 `WORKFLOW_GITHUB_GRANTS` にもファイル名を登録する）。

## `concurrency` の使い分け

| 対象                              | `concurrency` の設定                                                                                              | 理由                                                                                                                           |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `main` への push で動く検証ジョブ | ジョブ単位で `cancel-in-progress: true` を付ける（ワークフロー全体への指定は `msch` の `workflow-cancel` が拒否） | キューがまとめた PR 群に対し最新コミットの 1 回だけ走らせれば足りるため                                                        |
| デプロイ・リリースのジョブ        | `cancel-in-progress` は付けず、待機中の古い実行だけを置き換える                                                   | 実行途中で止めると中途半端な配備状態が残るため                                                                                 |
| `up-to-date.yml`                  | `concurrency` 自体を一切書かない                                                                                  | 必須チェックの実行がキャンセルされると GitHub が未通過扱いのまま固定し、PR が永久にブロックされるため（`masseater.dev` #1435） |

## 自前マージキュー（`update-branches`）の仕組み

GitHub 公式のマージキューは Organization 所有リポジトリでしか使えないため、`masseater.dev` の credentials Worker（`infra/repositories`）で自前のマージキューを動かしている。`update-branches.yml` は OIDC で `/queue/wake` に合図を送るだけであり、Worker 側でも 2 分ごとの cron で全リポジトリを走査する（使い方は `SKILL.md`（`principle-repo-conventions`） の「PR・マージキュー・破損時の対応」に従う）。

- **対象と準備完了条件**：ドラフト以外の全 PR が対象となる（人間が付けた自動マージはキューが解除し、ボット設定分は維持する）。競合がなく必須チェック通過済み（`CLEAN` / `UNSTABLE` / `HAS_HOOKS`）で、かつ自分より下の未マージ PR（自分のベースになっているブランチや、自分の head が含んでいる別 PR）がない時点で準備完了となる（デフォルトブランチで `verify` が赤の間はボット PR のみ待機する）。
- **バッチマージとフォールバック**：チェック中の PR が残っている間は最初の準備完了から最大 3 分待って合流させ、2 本以上揃えば開かれた順に `queue/batch` ブランチへスクワッシュコミットを積む。バッチ PR で `up-to-date` を通してからデフォルトブランチを 1 回だけ fast-forward し、各 PR ブランチを対応コミットへ付け替えて直線履歴のまま Merged にする（バッチ不可・検査失敗・ブランチ変動時は閉じて 1 本ずつのスクワッシュマージへ戻す）。マージ後は子 PR のベースをデフォルトブランチへ付け替えて連鎖的に処理し、一括マージした直近 20 件の PR を記憶して `main` の `verify` 失敗時の修正依頼に添える。
- **ルールセット条件と失敗通知**：ブランチの事前更新を強制しないため、ルールセットでは `strictRequiredStatusChecksPolicy: false` とする。競合や必須チェック失敗時は head コミットごとに 1 回だけコメントを残して放置する。

## ログ・キャッシュ・計測・認証

- **CI のログ**：R2 などにログを溜めない。必要になったときに GitHub API から取って読み、残すのは抽出した数値だけにする。目的は遅い・落ちる原因を見つけることだからである。(owner, 2026-11-18)
- **クラウドのセッションからログを読む**：`https://api.github.com/...` を `Authorization: Bearer session-proxy` で呼ぶ（Node の `fetch` には `NODE_USE_ENV_PROXY=1` が要る）。run の一覧は `created` で絞っても 1,000 件で頭打ちになるので、4 時間ごとに区切る。ジョブのログは `/actions/jobs/<id>/logs`、run 全体は `/actions/runs/<id>/attempts/<n>/logs`（zip）にある。private リポジトリのジョブが steps 0 で落ちているときは、課金エラーが check run の annotations にしか出ないので、そちらを読む。
- **cache ジョブ**：push のたびには動かさない。毎時の schedule と手動の dispatch だけで動く `cache.yml` に置き、push の CPU を `verify` に回す。Rust や依存を変えて main に入れたスレッドは、待たずに main の `cache.yml` を dispatch してよい。(owner, 2026-11-18)
- **CI のテレメトリ**：Worker では受けない（費用がかかる）。ジョブの中で OpenTelemetry Collector を動かし、ファイルに書いて run の artifact に残す。計装は自動計装を基本にする。author のメールをそのまま出す `dash0hq/otel-cicd-action` は使わない。public リポジトリの artifact は公開になるので、計装を足す前に秘密が入らないか確かめる。(owner, 2026-11-18)
- **目印のタスク**：ワークフローのステップは、`daily:persist` のように宣言した目印のタスクで分岐させる。大きなデータディレクトリを `hashFiles` に渡して分岐させない。約 20 万ファイルで `hashFiles` があふれて落ちるからである。
- **認証情報**：リポジトリごとに Actions secret を手で登録しない。CI に権限が足りないときは、ブローカーの `credential-grants.ts` のプロファイルを直してマージする。持ち主はトークンを作らず、渡さない。(owner, 2026-11-01)
- **デプロイの concurrency**：デプロイのグループに `queue: max` を足さない。長い run が 1 本あるだけで後続がすべて止まったからである。ワークフロー単位の `cancel-in-progress` は走っているデプロイを殺すので、後の push がやり直すジョブにだけジョブ単位で付ける。
- **`vp run` のオプション**：`vp run` のオプションはタスク名より前に書く。後ろに書くとタスクへの引数になる。`vp` のタスクはパッケージのディレクトリで動くので、ワークスペースのルートからの相対パスを渡さない。

- **OIDC の `sub`**: 2026-07-15 以降に作ったリポジトリの `sub` は ID 入りの `repo:<owner>@<id>/<repo>@<id>:ref:...` である。旧形式のままではトークン交換が 403 になり、デプロイが止まる。
