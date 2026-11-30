---
name: check-monkey-test
description: Find crashes, hangs and uncaught errors that only random input exposes, from the daily monkey-test run in masseater.dev, and cover the owner-only sites that CI cannot reach. Use when running the monkey test check of the daily audit.
---

# check-monkey-test

## Why this skill exists and the state it aims for

This skill exists because the failures that random input finds, such as a published CLI that dies on a file with invalid bytes, a page that throws after a burst of clicks, or a form that returns a server error on a garbage string, appear only when someone does something no test author imagined. Verify never does it, and a model asked to try "a few odd inputs" tries the same few every time and judges what it sees differently each day. A run that depends on that judgment finds nothing the next day.

モンキーテストは、デプロイされたものを叩くことだけではない。ツールそのものを、それを使う人がやらかしそうな入力で叩くことも含む。中身を知らない利用者として入力だけを与え、出てきたものを見る、ブラックボックステストの考え方で行う。特に、異常に長い名前や連続した文字列、巨大な表、深い入れ子、空の項目、変わった Unicode、大量のページは、利用者がよくやるので必ず入れる。ドキュメントを生成するツール（intent-book など）は、こうした入力から生成したサイトを複数の幅と明暗で開き、崩れを調べる。

The state it aims for is that the same random input is replayed from a seed, every failure is a line a program printed and not an opinion, and each failure reaches the thread that owns the app within a day.

## Rules

- 公開した生成ツールは、デプロイ先だけでなく、利用者の入力から作った出力も検査する。`tools/monkey-test` は、公開済みの `@r_masseater/intent-book` に異常なスキルパッケージを与えてサイトを作り、`doc-build`（生成の失敗）と `doc-layout`（幅と明暗ごとの崩れ）の行を出す。新しい生成ツールを公開したら、同じ形の検査をそこに足すよう依頼する。
- 費用を抑えるため、探索も判定もスクリプトに任せ、このスキルを動かすモデルは何も探索しない。ジョブのログの行を読み、振り分けるだけにする。Access 配下のサイトの実行も、コマンドを走らせてその行を読むだけにする。
- Change nothing. Return findings as concrete fixes for the owner.
- The run lives in `tools/monkey-test` of masseater.dev as the `daily` task of the workspace, so `daily.yml` runs it with the other daily jobs. It lists the targets by itself: the owner's published npm packages with a bin, the custom domains of the Cloudflare account that answer with a public HTML page, the Tauri desktop apps found from their `tauri.conf.json` (the front end is served from its dev server with the Tauri IPC replaced), the custom domains whose `/mcp` answers with an OAuth challenge (every read-only tool is called with generated arguments), and the sites whose Access token it is given. Do not keep or pass a list of targets in this skill, because a fixed list goes stale the day an app is added.
- Read the latest run of `daily.yml` in masseater.dev and its `monkey-test` job through the GitHub MCP tools; cloud sessions get 403 from the GitHub API directly. Collect each line of the form `monkey.finding <kind> <target> <detail>`. The last line `monkey.done seed=<n> findings=<n>` gives the seed; the same seed replays the same input. The job fails while any finding exists, so a red job is the signal and the lines are the content.
- CI has no way to pass an Access token, so the owner-only MCP servers, which are the servers the owner runs that `portal_list_servers` returns, are covered here through the masseater-mcp portal that the owner is already logged in to. Take the servers from that listing each run, never from a list in this skill, because a server added tomorrow would be skipped silently. Follow [references/portal-run.md](references/portal-run.md): dump the read-only tools with `codemode.tools()`, let `node bin/monkey-test.ts --portal-tools` plan the calls from a seed, run the plan in `portal_codemode_execute`, and judge the returned kinds with `--portal-outcomes`. Never ask the owner to log in, to open a browser or to issue a token for this. Never write a token to a file, a log, a pull request or the report. Only the portal route is for MCP servers; for the page-load and click checks of a site behind Access, get a token with the portal `get_access_token` tool and pass `MONKEY_ACCESS_TOKENS` (a JSON object that maps each host to its token) when it returns `ok`, and report the site as not covered when it returns `login`. The run sends only GET and HEAD requests and aborts anything else, so it changes nothing on the site.
- Route each finding like the rest of the daily audit. Tell the owning thread the kind, the target, the seed and the detail, and ask it to fix the cause; a finding on a published package goes to the thread that owns that package, and one on a site to the thread that owns the site. Do not ask anyone to silence a finding, to skip a page or to catch an error without handling it. Send findings with no owner together as one request for a single new thread.
- A finding that disappears on a re-run with the same seed is still a finding, because the input was the same and the app is not deterministic; report it with that fact.
- Report a check that could not run first: the `monkey-test` job missing or cancelled, an Access token that could not be obtained, or the install of a package that failed. A silent gap looks the same as a clean run.
- 直したスレッドには、直す PR に再発防止を含めるよう頼む。機械で判定できるなら msch の検査か lint かテストにし、できないときだけスキルの規則に書く。種類ごとの手は references/finding-kinds.md にあり、見つかった不具合が表に無い種類なら、直す PR でその表に足す。
