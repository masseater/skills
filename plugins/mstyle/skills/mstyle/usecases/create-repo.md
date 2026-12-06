---
description: 新しいリポジトリを作るとき、アプリやライブラリを別リポジトリに切り出すときに読む。
metadata:
  keywords: リポジトリを作る, 新規リポジトリ, 切り出し, 分割, 公開, gh api user/repos, IaC
---

# リポジトリを作る

## 基づく原則

- <skill:mstyle-principles#principle-split-on-facts>
- <skill:mstyle-principles#principle-proceed-without-asking>
- <skill:mstyle-principles#principle-one-place>

## 手順

そのままタスクの一覧に写す。

1. [リポジトリの役割](../references/repositories.md) の表で、置き場所が既存のどのリポジトリにも当たらないことを確かめる。当たるなら、そのリポジトリのワークスペースに置いて終える。
2. 切り出すなら、分ける効果（CI の時間など）を実測し、何をどこへ移すかの表を持ち主に見せて OK を得る。
3. 作業中のクラウドセッションから `gh api user/repos -f name=<名前> -F private=true` で作り、セッションに加える。クラウドの GitHub 接続は private でしか作れず、GitHub App のトークンは個人アカウントにリポジトリを作れない。
4. 返ってきた ID をすぐ masseater.dev の `infra/repositories/alchemy.github.ts` の `PUBLISHES` に足して main へ入れ、次の deploy で public にする。
5. 履歴が要るものは履歴ごと移す。共有部分は ecosystems の `masseater-utils` のサブパスにして npm から使う。
6. `AGENTS.md`、mstyle と原則のプラグインを有効にする `.claude/settings.json`、Vite+ の `verify` と `ci`、msch、pre-push フックを、既存の切り出したリポジトリと同じ形で置く。
7. 設定、アーカイブは masseater.dev の `infra/repositories/alchemy.github.ts` で行う。持ち主に手作業を頼まない。
8. 空のコンテナに新しくクローンして `vp install` と `vp run verify` が通ることを確かめる。
9. [リポジトリの役割](../references/repositories.md) の表に足す。

## 返事

作ったリポジトリの URL、移したもの、公開の状態を伝える。
