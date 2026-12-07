---
description: 持ち主のリポジトリの外にある上流へ issue を出すときに読む。
---

# 上流のリポジトリに issue を出す

クラウドのスレッドは、持ち主のリポジトリの外に issue を作れない。`add_repo` には push 権限が要り、GitHub MCP は持ち主のリポジトリに絞られているからである。持ち主は issue の下書きを投稿の前に読みたいので、投稿は持ち主が行う。

1. issue を英語で書く。持ち主の個人情報は入れない。
2. `gh api -X GET search/issues -f q='repo:<owner>/<repo> <キーワード> is:issue'` で重複を探す。
3. `https://github.com/<owner>/<repo>/issues/new?title=...&body=...` のリンクを、`attached_outputs` の `link` として持ち主に渡す。ref は 2,048 バイトまでなので本文は短くし、長い下書きは `/mnt/project-files/upstream-issues/` に置く。
