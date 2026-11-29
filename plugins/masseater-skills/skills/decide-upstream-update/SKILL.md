---
name: decide-upstream-update
description: Decide, for an upstream that released after the recorded verdict, whether to adopt its changes, skip them or change how the workspace follows it. Use when the integrated audit finds an undecided upstream update in the daily report.
---

# decide-upstream-update

## Why this skill exists and the state it aims for

This skill exists because a reimplementation is a local optimum: it was made because the upstream did not fit at the time, and nothing asks later whether it still does not. The upstream keeps gaining features, and a thread that is fixing the reimplementation never reads them, so the owner ends up maintaining by hand what the upstream now does.

The state it aims for is that every upstream release is read once by a stronger model and ends in one of three decisions, adopt, skip or change the approach, each with its reason on record, so that the same release is never judged twice and the reason a reimplementation exists is questioned whenever its upstream moves.

## Rules

- Take each `msch-upstream` line of the daily report as one decision. The workspace's `AGENTS.md` and README say what it follows and what it deliberately leaves out; read them first.
- Read what changed between `reviewed` and the latest release from the release notes, the changelog and the diff. Do not decide from memory of the upstream.
- Judge each change against why the workspace exists:
  - `adopted` when the change belongs to what the workspace follows. The implementing thread ports it and re-records the fixtures.
  - `skipped` when the change is outside what the workspace follows or contradicts a decision the owner made, such as a rule the workspace leaves out on purpose. Say which.
  - `changed` when the upstream now does what the reimplementation was made for, or the reason it was made has ended. The way of following changes, for example replacing the reimplementation with the upstream or owning a copy.
- A `changed` verdict that replaces or removes the reimplementation is a proposal to the owner, with the facts that support it. Do not implement it until the owner says go. Adopted and skipped need no approval.
- Send each decision to the coordinator through `message_coordinator`, with the workspace, the versions read, the verdict and a one-line reason. The implementing thread writes `reviewed` (the latest version read, never above it), `verdict` and `reason` into the `upstream` record of the workspace's `package.json`, bumps the version, and ports an adopted change in the same pull request.
- Add no recurring check for this. The decision runs inside the integrated audit.
