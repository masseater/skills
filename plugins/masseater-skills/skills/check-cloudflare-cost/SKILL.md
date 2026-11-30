---
name: check-cloudflare-cost
description: Find designs that raise the Cloudflare bill and metered usage with no cap across all masseater repositories, using production usage as well as code. Use when running the Cloudflare cost check of the daily audit.
metadata:
  daily-check: read
---

# check-cloudflare-cost

## Why this skill exists and the state it aims for

This skill exists because Cloudflare cost is set by production behavior, not by code review: a loop, a retry or an uncapped model call looks harmless in a diff and becomes the bill days later, and no repository's gate sees usage. The state it aims for is that total usage stays within what the Workers Paid plan includes, judged across the whole account because the repositories share it, and every source that can exceed it is either capped in infrastructure as code or reported.

## Rules

- Change nothing. Return findings as concrete fixes for the thread that owns the files, so the audit never collides with work in progress.
- Check production usage, not only code and configuration: the GraphQL Analytics API for Workers, Durable Objects, D1, Queues and the rest, and the AI Gateway logs for Workers AI.
- Judge the totals against the Workers Paid included usage for the whole account, other repositories such as mirucord included.
- Report each pay-as-you-go source that has no cap in infrastructure as code, and each design that raises cost.
- For anything that adds more than $0.10 a day beyond the free or included usage, state that the owner must approve it.
- When a violation can be detected mechanically, add a proposal to put it into a msch check, so every repository receives it.
- Measure included usage over the billing period, not the calendar month. Read its start and end from `current_state.billing_period_start` and `billing_period_end` of `GET /accounts/{id}/billing/spend-policies`, and sum from the start date. Workers Paid includes 30M CPU ms per period, so a calendar-month sum can report a quota as nearly spent while the period has only just begun.
- Workers AI neurons are billed per UTC day above the 10,000 free neurons of that day (11-23: 48.6k neurons billed $0.42, 11-27: 18.8k billed $0.097). Compare `aiInferenceAdaptiveGroups` with `aiGatewayRequestsAdaptiveGroups` per model, and group `aiInferenceAdaptiveGroups` by `requestSource`. Any source other than `aig binding` skipped the gateway and its spend limit.
- A gateway spend limit is in dollars, applies only to requests that pass the gateway, and is eventually consistent. After a gateway change, read the live gateway and check its `spend_limits`, and report when no request has yet been blocked at the limit instead of calling the cap effective. To show that a gateway cap blocks at all, run the `task` workflow in masseater.dev on main with the `verify-gateway-cap` task and the `repository` credentials: it makes a temporary gateway with a tiny limit and needs a 429 after one 200 (confirmed 2026-11-28). That proves the mechanism, not the rule on `default`, so still look for a real 429 or a day billed within the cap.
- Before calling a Worker stray or archived, find the stack that owns it in the repositories' `alchemy.run.ts` files and check its last deploy. A Worker whose app lives in a monorepo workspace is in use even when its original repository is archived, and stopping it only lasts until the next deploy.
