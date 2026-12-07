---
description: npm の版やパッケージ全体を deprecate するときに読む。
---

# 指定版またはパッケージ全体を deprecate する

1. 持ち主から明示的に依頼された対象であることを確かめ、件数（最大承認回数）を伝えてから、未ログインなら [`log-in`](npm-log-in.md) を済ませる。
2. 全対象を 1 コマンドにまとめる。次のコマンドを `run_in_background` で起動する。バージョンを省くと全バージョンが対象になる。

   ```sh
   node references/repo-conventions/scripts/npm-web.ts deprecate "<message>" <package-name[@v1,v2]>...
   ```

3. `APPROVALS <件数>` が出たら全 `APPROVAL <url> <対象>` 行を 1 通で渡し、`DONE deprecate <対象>` の完了を待つ。
4. 5 分を超えて `EXPIRED` になった対象があれば、その対象だけに絞って再実行する。
