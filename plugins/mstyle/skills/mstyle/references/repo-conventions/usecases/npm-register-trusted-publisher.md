---
description: npm の Trusted Publisher をまとめて登録するときに読む。
---

# Trusted Publisher を一括登録する

1. 対象パッケージがレジストリ上に存在することを確かめ、未作成なら先に [`claim-new-name`](npm-claim-new-name.md)、未ログインなら [`log-in`](npm-log-in.md) を済ませる。
2. 承認 1 回で済むよう全対象を 1 コマンドにまとめる。次のコマンドを `run_in_background` で起動する。

   ```sh
   node references/repo-conventions/scripts/npm-web.ts trust <owner/repo> <workflow-file> <environment> <package-name>...
   ```

3. `APPROVAL <url> <対象>` が出たら即座に持ち主へ渡し、各パッケージで `UNTRUSTED`（既存設定がある場合）に続いて `TRUSTED` が出ることを確認する。
4. `publish.yml` を走らせて OIDC 公開が通ることを確かめる。
