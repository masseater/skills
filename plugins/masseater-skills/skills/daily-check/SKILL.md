---
name: daily-check
description: Run the daily audit of every masseater repository by running every use case of this skill in name order, routing findings to the threads that own them. Use when the daily check scheduled task fires or the owner asks for the daily check.
---

# daily-check

## Why this skill exists and the state it aims for

This skill exists because the problems that matter most across the repositories are the ones no repository's own gate sees, and they pile up unowned: the owner would otherwise have to notice and say the same thing again. Putting every check in one run without a shared way to report means findings collide with threads already working in the same files, or land as changes on judgments the run was unsure about.

The state this skill aims for is that every finding reaches the thread that can act on it with a concrete fix, anything uncertain reaches the coordinator immediately, and the owner reads one short report a day.

## Rules

- Run every file in `usecases/` in name order. A new check joins the run by adding a file there, so this skill needs no edit. The criteria of each check live in its file; the rules below hold for all of them.
- Change nothing. A check returns findings as concrete fixes for the thread that owns the files, so the audit never collides with work in progress.
- Take the view from above the individual repositories, threads and checks. The ideal state is the one the hub describes: its target state, its principles and the completed stack. Do not define a second one. For what each check looks at, judge where the current state differs from it, and propose a change for each difference. A repository can pass every check and still be far from the ideal, so a list of the violations a check reports is not the finding. Propose rebuilding the whole current state from scratch when that is the right fix: the repositories have one maintainer and no compatibility to keep, so a rebuild is cheap, while patching a wrong structure piece by piece leaves the difference in place. A rebuild is sent as a finding with its grounds and is never done inside the run.
- When a criterion that a check judges by reading could be decided by a machine, or a repository holds its own test, script or workflow step that checks a repository convention, the finding is to move it into msch by the procedure in [move-criteria-to-msch](../repo-conventions/usecases/move-criteria-to-msch.md), and not to report the same violation again each day.
- Before anything else, list the project's threads. If another thread titled `日次監査` is neither resolved nor finished, the previous run is still going: do nothing, resolve this thread and stop. Two runs would send the same findings twice.
- Start from the repositories that exist now: list the owner's non-archived, non-fork repositories and keep the ones whose AGENTS.md or CLAUDE.md points at the repo conventions; add any that are missing from the session. A fixed list goes stale the day a repository is added.
- Route each finding to its owner: find the owning thread in the thread list and send the concrete fix through `message_coordinator`. Never message another thread directly, because the coordinator batches and tracks them. Send the findings that have no owner together, as one request for a single new thread, so the day produces one thread and not one per finding.
- Report unsure or unmanageable findings to the coordinator on the spot, with the facts and the point of doubt, and draw no conclusion. A confident wrong conclusion costs more than one extra message.
- Write the report in Japanese, because the owner reads Japanese. Keep it under 2000 characters, use the check names as headings, include only the checks that found something, and put the same text in this thread and in the message to the coordinator. If every check is empty, write one line. Start the report with every check that could not run and every source that could not be read, with the reason, because a silent gap looks the same as a clean check. Do not use Python anywhere.
- Resolve this thread when the report is sent and every pull request the run opened is merged or closed, so the next day's guard does not see a stale run.

## ユースケース

- [`ci-duration`](usecases/ci-duration.md). GitHub Actions の実測から、遅くなったままの CI を見つける。
- [`cloudflare-cost`](usecases/cloudflare-cost.md). Cloudflare の請求を押し上げる設計と、上限のない従量課金を、本番の使用量から見つける。
- [リポジトリをまたぐ類似関数](usecases/cross-repo-similar-code.md). 別々のリポジトリにある似た関数を見つける。
- [`monkey-test`](usecases/monkey-test.md). ランダムな入力でだけ現れるクラッシュ、ハング、未捕捉エラーを見つける。
- [`private-terms`](usecases/private-terms.md). 持ち主の非公開の所属や活動が公開リポジトリに書かれていないかを走査する。
- [`repeated-corrections`](usecases/repeated-corrections.md). どの検査にも引っかからない違反を見つけ、持ち主が同じ指摘を二度しなくて済むようにする。
- [規約との比較](usecases/repo-conventions.md). すべてのリポジトリを規約の全観点と比べ、検出されない違反に検査かリファクタを提案する。
- [`similar-code`](usecases/similar-code.md). リポジトリの中の似た関数を、足りない抽象化として見つける。
- [`skill-rules`](usecases/skill-rules.md). スキルに書かれた規則のうち、msch の検査で機械的に判定できるものを見つける。
- [`upstream-exits`](usecases/upstream-exits.md). 出口の条件が満たされた上流からの逸脱を見つける。
- [`upstream-updates`](usecases/upstream-updates.md). 最後の判定のあとに新しい版を出した、再実装元の上流を見つける。
