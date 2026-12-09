---
description: 上流のリポジトリに issue を起票するときに読む。
---

# 上流のリポジトリに issue を出す

`add_repo` には push 権限が要り、GitHub MCP の対象も持ち主のリポジトリに限られるため、クラウドのスレッドからは外部リポジトリに issue を立てられない。また、持ち主が投稿前に下書きを確認できるよう、実際の投稿は持ち主に任せる。

1. issue を英語で書く。持ち主の個人情報は入れない。
2. `gh api -X GET search/issues -f q='repo:<owner>/<repo> <キーワード> is:issue'` で重複を探す。
3. `https://github.com/<owner>/<repo>/issues/new?title=...&body=...` のリンクを `attached_outputs` の `link` として持ち主に渡す。ref は 2,048 バイトまでなので本文は短くし、長い下書きは `/mnt/project-files/upstream-issues/` に置く。
