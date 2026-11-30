---
name: check-upstream-updates
description: Find upstreams of reimplemented workspaces that released after the last recorded verdict, from the daily msch-upstream run. Use when running the upstream update check of the daily audit.
metadata:
  daily-check: read
---

# check-upstream-updates

## Why this skill exists and the state it aims for

This skill exists because a reimplementation is made from one version of its upstream, and the upstream keeps moving after that: it gains features and fixes, and one day it may cover what the reimplementation was made for. Each thread that touches the reimplementation sees only its own task, so no one reads the upstream's changes, and the copy drifts until someone notices by hand.

The state it aims for is that every upstream release is put in front of the integrated audit once, and that none is left unread because the daily report did not mention it.

## Rules

- Change nothing and route nothing to a thread. The decision belongs to the integrated audit.
- Read the latest run of `daily.yml` in masseater.dev and ecosystems and its root `daily` job through the GitHub MCP tools. The job runs `msch-upstream` where GitHub lookups work; cloud sessions get 403 from the GitHub API directly.
- The job passes even when an upstream released, so that the failure wake of `daily.yml` stays for broken jobs and this audit is the only path for upstream releases. Read the log of the job, not its result.
- Copy each line of the form `<file>:<line> upstream <source> after <version>: ...` into the report as it is, so the integrated audit can read the workspace, the upstream and the version without opening the job.
- Report a `could not be checked` line as a finding of its own.
