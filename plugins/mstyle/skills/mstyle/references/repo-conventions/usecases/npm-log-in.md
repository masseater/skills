---
description: npm のセッショントークンを取るときに読む。
---

# セッショントークンを取得する

1. 承認リンクを今すぐ出してよいか持ち主に確かめる。
2. `node references/repo-conventions/scripts/npm-web.ts login` を `run_in_background` で起動する。
3. 出力された `APPROVAL https://www.npmjs.com/login?next=/login/cli/<id>` の行を即座に持ち主へ渡す。
4. `LOGGED_IN` の出力を確認して完了とする（失効時は同じ手順を再実行する）。
