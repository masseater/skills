# upstream-exits

An upstream deviation is temporary by definition, and the day it stops being needed no one is looking: the patch stays, drifts from upstream, and breaks a later upgrade. The moment an exit condition is met, one thread must remove the deviation.

- Read the latest run of `daily.yml` in masseater.dev and ecosystems and its root `daily` job through the GitHub MCP tools. The job runs `msch-exits` where npm, crates.io and GitHub lookups work; cloud sessions get 403 from the GitHub API directly.
- The job passes even when an exit condition is met, so that the failure wake of `daily.yml` stays for broken jobs and this audit is the only path for exits. Read the log of the job and collect each line of the form `<file>:<line> <section> <key>: the exit condition ... is met`.
- For every met entry, name one owner for a single pull request that removes the entry and its patch file and passes verify. If verify still needs the deviation, the pull request replaces the condition with the next event.
- Report a `could not be checked` entry as a finding of its own.
