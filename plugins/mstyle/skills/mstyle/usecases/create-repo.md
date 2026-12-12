---
description: 新しいリポジトリを作るとき、アプリやライブラリを別リポジトリに切り出すときに読む。
metadata:
  keywords: リポジトリを作る, 新規リポジトリ, 切り出し, 分割, 公開, gh api user/repos, IaC
---

# リポジトリを作る

## 前提

- <skill:mstyle-principles#principle-split-on-facts>
- <skill:mstyle-principles#principle-proceed-without-asking>
- <skill:mstyle-principles#principle-one-place>

## 手順

1. [リポジトリの役割](../references/repositories.md) の表と照合し、既存のどのリポジトリにも当てはまらないことを確かめる。当てはまるならそのリポジトリのワークスペースに置いて終える。
2. 既存リポジトリから切り出す場合は、分割で改善する数値（CI 時間など）を実測し、移行対象の対応表を持ち主に出して承認を得る。
3. 作業中のクラウドセッションから `gh api user/repos -f name=<名前> -F private=true` で作成し、セッションに追加する。クラウドの GitHub 接続は private でしか作れず、GitHub App トークンは個人アカウントに作れない。
4. 返ってきたリポジトリ ID をすぐ `PUBLISHES` に足して main へ入れる。`PUBLISHES` は masseater.dev の `libs/exposure-protocol/src/declare-public-repository/public-repositories.ts` で定義している。infra がそのリポジトリを public に切り替える。
5. 変更履歴を残す対象は履歴ごと移し、複数リポジトリで共有するコードは ecosystems の公開パッケージ（[リポジトリの役割](../references/repositories.md) の分け方に従う）に切り出して npm 経由で使う。
6. 既存の分離済みリポジトリと同じ構成で、`AGENTS.md`、mstyle と原則プラグインを有効化した `.claude/settings.json`、Vite+ の `verify`・`ci` タスク、msch、pre-push フックを揃える。
7. リポジトリの設定変更やアーカイブは masseater.dev の `infra/repositories/alchemy.github.ts` で管理し、持ち主に手作業を頼まない。
8. 空のコンテナに新しくクローンして `vp install` と `vp run verify` が通ることを確かめる。
9. [リポジトリの役割](../references/repositories.md) の表に新しいリポジトリを追記する。

## 返事

作成したリポジトリの URL、移した対象、公開設定の状態を伝える。
