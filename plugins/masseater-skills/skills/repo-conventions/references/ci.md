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

GitHub 公式のマージキューは Organization 所有リポジトリでしか使えないため、`masseater.dev` の credentials Worker（`infra/repositories`）で自前のマージキューを動かしている。`update-branches.yml` は OIDC で `/queue/wake` に合図を送るだけであり、Worker 側でも 2 分ごとの cron で全リポジトリを走査する（使い方は [`SKILL.md`](../SKILL.md) の「PR・マージキュー・破損時の対応」に従う）。

- **対象と準備完了条件**：ドラフト以外の全 PR が対象となる（人間が付けた自動マージはキューが解除し、ボット設定分は維持する）。競合がなく必須チェック通過済み（`CLEAN` / `UNSTABLE` / `HAS_HOOKS`）で、かつ自分より下の未マージ PR（自分のベースになっているブランチや、自分の head が含んでいる別 PR）がない時点で準備完了となる（デフォルトブランチで `verify` が赤の間はボット PR のみ待機する）。
- **バッチマージとフォールバック**：チェック中の PR が残っている間は最初の準備完了から最大 3 分待って合流させ、2 本以上揃えば開かれた順に `queue/batch` ブランチへスクワッシュコミットを積む。バッチ PR で `up-to-date` を通してからデフォルトブランチを 1 回だけ fast-forward し、各 PR ブランチを対応コミットへ付け替えて直線履歴のまま Merged にする（バッチ不可・検査失敗・ブランチ変動時は閉じて 1 本ずつのスクワッシュマージへ戻す）。マージ後は子 PR のベースをデフォルトブランチへ付け替えて連鎖的に処理し、一括マージした直近 20 件の PR を記憶して `main` の `verify` 失敗時の修正依頼に添える。
- **ルールセット条件と失敗通知**：ブランチの事前更新を強制しないため、ルールセットでは `strictRequiredStatusChecksPolicy: false` とする。競合や必須チェック失敗時は head コミットごとに 1 回だけコメントを残して放置する。
