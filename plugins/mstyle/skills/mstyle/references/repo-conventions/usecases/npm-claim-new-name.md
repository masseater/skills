---
description: 未公開のパッケージ名を仮版で確保するときに読む。
---

# 未公開のパッケージ名を仮版で確保する

未公開名はレジストリ上にパッケージが存在するまで Trusted Publisher を登録できず OIDC 初回公開も通らないため、先に `0.0.0` の仮版を出して名前を確保する。

1. 確保する件数（＝必要な承認回数）を持ち主に伝え、未ログインなら [`log-in`](npm-log-in.md) を先に済ませる。
2. 全パッケージのディレクトリを 1 回で渡す。`node references/repo-conventions/scripts/npm-web.ts claim <package-dir>...` を `run_in_background` で起動する。`name`・`license`・`repository`・`homepage`・`bugs` だけを含む仮のバージョンが作られる。
3. `APPROVALS <件数>` が出たら全 `APPROVAL <url> <対象>` 行を 1 通で渡し、全件が `DONE` を経て `VISIBLE`（反映まで約 1 分）になるのを待つ。
4. 全件の `VISIBLE` を確認してから [`register-trusted-publisher`](npm-register-trusted-publisher.md) へ進む。
