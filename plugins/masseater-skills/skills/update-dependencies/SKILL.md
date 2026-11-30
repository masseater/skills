---
name: update-dependencies
description: Merge the dependency update pull requests and the floating pull requests of all masseater repositories through release, and rewrite code to use the new features of the bumped versions. Use when the dependency updates scheduled task fires or the owner asks to handle the updates.
---

# update-dependencies

## Why this skill exists and the state it aims for

This skill exists because an update pull request lands the version but not its features: the code keeps the old way until someone reads the release notes, and the new way never gets used. Pull requests that nobody owns also wait: a bot's update that broke something, or a branch no thread finished, sits open while main moves on.

The state it aims for is that every open update pull request and floating pull request is merged and released, the code uses what the installed versions offer, with existing code migrated and the use enforced mechanically, and nothing is left open without a reason.

## Rules

- This skill changes code. Open pull requests, run verify and merge them through the merge queue yourself. Do the file edits and the work in the main session only, without subagents.
- List the owner's non-archived, non-fork repositories now and take every open pull request: the bot's dependency updates and the ones nobody is working on. Merge each through release. When an update breaks something, fix the cause in place, for example by running the repository's generator that the update made stale; do not leave the pull request waiting and do not add a check or a task to notice it.
- A published package needs its version bumped in the pull request and its release to finish. Do not call a pull request done at the merge.
- For every version bumped by those pull requests, read the release notes and changelogs up to today's latest, not from memory. Always cover pnpm, Node.js, TypeScript, Effect, oxlint, Vite+, Alchemy and `@tanstack/*` when they are in use, and as many other libraries as you can.
- Look for places where a feature of the installed version makes the implementation more efficient or effective, and rewrite them. Adopt each one by migrating the existing code and enforcing the use mechanically.
- Changelogs: `raw.githubusercontent.com` for the Effect, Alchemy and oxc changelogs, and unpkg for the pnpm changelog. Read Vite+ and TypeScript releases through the web fetch agent.
- Removing deviations from upstream (overrides, patches) is not done here: the exit conditions are read by the daily audit.
- Report the pull requests merged and released, and the ones left open with the reason. When every pull request is merged and released or has its reason written, this run is done.
