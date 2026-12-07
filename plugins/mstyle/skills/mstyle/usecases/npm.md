---
description: npm にパッケージを公開する、名前を取る、公開の設定を変えるときに読む。
metadata:
  keywords: npm, publish, 公開, パッケージ, Trusted Publishing, リリース
---

# npm に公開する、書き込む

## 基づく原則

- <skill:mstyle-principles#principle-proceed-without-asking>

## 手順

そのままタスクの一覧に写す。

1. 公開するパッケージが [公開パッケージの基準](../references/repo-conventions/references/published-packages.md) と [入口の決まり](../references/repo-conventions/references/entry-points.md) を満たすか確かめる。
2. [公開の手順](../references/repo-conventions/usecases/publish-npm-package.md) に従ってバージョンを上げ、PR を main へ入れる。
3. 新しい名前の確保、Trusted Publisher の登録、deprecate が要るときは、[npm への書き込み](../references/repo-conventions/usecases/npm-web-auth.md) に従い、承認リンクを 1 通にまとめて持ち主に渡す。
4. 公開された版をレジストリで確かめる。

## 返事

公開した版を伝える。承認が要るときは、それを頼む 1 通だけを送る。
