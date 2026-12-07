---
description: npm の trust、公開、deprecate の挙動を確かめるときに読む。
---

# npm レジストリの挙動

公式仕様は [npm trust](https://web.archive.org/web/20261114162607/https://docs.npmjs.com/cli/v11/commands/npm-trust/)、[Trusted publishers](https://web.archive.org/web/20261202110615/https://docs.npmjs.com/trusted-publishers/)、[deprecate](https://web.archive.org/web/20261019040207/https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions/)、[2FA](https://web.archive.org/web/20261121050242/https://docs.npmjs.com/about-two-factor-authentication/)、[Staged publishing](https://web.archive.org/web/20261205001327/https://docs.npmjs.com/staged-publishing/) を参照する。以下は公式文書に記載のない npm 11.20 での実測挙動である。

| 項目                             | レジストリの挙動                                                                                                                                                                                              | 扱い                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 承認リンクの発行条件             | 書き込み時に `authType: "web"` がないと 401 本文に `authUrl`・`doneUrl` が入らず、`npmCommand` を省くと `Upgrade your client`（EOTP）になる                                                                   | 両方を必ず指定する                                                                                         |
| `doneUrl` の応答コード           | 承認前は `202`、承認後はワンタイムトークン付き `200`、失効後は `404` を返す                                                                                                                                   | `5xx` は一時エラーのためポーリングを止めず継続する                                                         |
| ワンタイムトークンと連続書き込み | トークンは 1 回の書き込みで失効し、使い回すと EOTP になって次の承認リンクも出ない。承認直後は `429` が返ることがある                                                                                          | 成功直後にトークンを破棄し、書き込み間は 1.5 秒空ける                                                      |
| 同一接続での承認省略             | 1 件目の承認後、同じ接続で後続の書き込みが OTP なしで通ることがある（`trust` では 22 件が 1 回の承認で通過）                                                                                                  | 1 件目の成功後に残りを OTP なしで試し、通れば `DONE ... (no approval needed)` として残りのリンクを使わない |
| `trust` のリクエスト形式         | `POST /-/package/<name>/trust` に `[{ "type": "github", "claims": { "repository": "<owner/repo>", "workflow_ref": { "file": "<file>" }, "environment": "<env>" }, "permissions": ["createPackage"] }]` を送る | `permissions` を省略しない                                                                                 |
| 初回確保後の反映遅延             | 公開直後は `?write=true` でも約 1 分間 `404` が返り、staged publishing の `0.0.0-stage` が先に見える場合がある                                                                                                | `VISIBLE` が出るまで待ってから `trust` を呼ぶ                                                              |
