# upstream

An upstream deviation (an override, a patch, a package extension, a Cargo patch) is temporary by definition, and the day it stops being needed no one is looking: the patch stays, drifts from upstream, and breaks a later upgrade. A reimplementation is made from one version of its upstream, and the upstream keeps moving: it gains features and fixes, and one day it may cover what the reimplementation was made for. The thread that touches either sees only its own task, so no one reads the upstream's changes. When an exit condition is met, one thread must remove the deviation; when an upstream releases, the release must be read once and decided.

- Read the latest run of `daily.yml` in masseater.dev and ecosystems and its root `daily` job through the GitHub MCP tools. The job runs `msch-exits` and `msch-upstream` where npm, crates.io and GitHub lookups work; cloud sessions get 403 from the GitHub API directly.
- The job passes even when an exit condition is met or an upstream released, so that the failure wake of `daily.yml` stays for broken jobs and this audit is the only path for both. Read the log of the job, not its result.

## Exit conditions

- Collect each line of the form `<file>:<line> <section> <key>: the exit condition ... is met`.
- For every met entry, name one owner for a single pull request that removes the entry and its patch file and passes verify. If verify still needs the deviation, the pull request replaces the condition with the next event.

## Upstream releases

- Collect each line of the form `<file>:<line> upstream <source> after <version>: ...`. Each is one decision, made now, by this run. The workspace's `AGENTS.md` and README say what it follows and what it deliberately leaves out; read them first.
- Read what changed between `reviewed` and the latest release from the release notes, the changelog and the diff. Do not decide from memory of the upstream.
- Judge each change against why the workspace exists:
  - `adopted` when the change belongs to what the workspace follows. The implementing thread ports it and re-records the fixtures.
  - `skipped` when the change is outside what the workspace follows or contradicts a decision the owner made, such as a rule the workspace leaves out on purpose. Say which.
  - `changed` when the upstream now does what the reimplementation was made for, or the reason it was made has ended. The way of following changes, for example replacing the reimplementation with the upstream or owning a copy.
- A `changed` verdict that replaces or removes the reimplementation is implemented like the others, with the facts that support it in the reason. No verdict waits for the owner's go.
- Send each decision to the coordinator through `message_coordinator`, with the workspace, the versions read, the verdict and a one-line reason. The implementing thread writes `reviewed` (the latest version read, never above it), `verdict` and `reason` into the `upstream` record of the workspace's `package.json`, bumps the version, and ports an adopted change in the same pull request.
- Add no recurring check for this.

A line that says `could not be checked` is a finding of its own, in either section.
