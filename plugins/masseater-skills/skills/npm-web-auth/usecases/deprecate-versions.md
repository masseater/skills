# 古い版を deprecate する

1. 持ち主が頼んだことを確かめる。承認が書き込みごとに 1 件要るので、件数を先に伝える。ログインしていなければ [`log-in`](log-in.md) を行う。
2. 全パッケージを 1 回のコマンドに渡す。`node scripts/npm-web.ts deprecate "<message>" <package-name>...` を `run_in_background` で動かす。`<package-name>@1.0.0,1.1.0` と書くと、その版だけが対象になる。版を書かなければ全版が対象になる。
3. 全パッケージの `APPROVAL <url> <対象>` の行が続けて出て、最後に `APPROVALS <件数>` が出る。その全行を 1 通のメッセージですぐ持ち主に渡す。持ち主が押した順に `DONE deprecate <対象>` が出る。
4. 5 分で切れたものは `EXPIRED` と出て、コマンドが失敗で終わる。切れた対象だけで、もう一度行う。
