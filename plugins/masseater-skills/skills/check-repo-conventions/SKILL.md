---
name: check-repo-conventions
description: Compare every masseater repository with every viewpoint of the repo conventions and propose checks and refactors for what is not detected. Use when running the repo conventions check of the daily audit.
metadata:
  daily-check: read
---

# check-repo-conventions

## Why this skill exists and the state it aims for

This skill exists because a repository can pass every warning and still be shaped wrongly: no warning asks for a slice that should exist or a layout that will not scale. The state it aims for is that every repository matches every viewpoint of the conventions, and what is not detected mechanically has either a check proposed for it or a refactor.

## Rules

- Change nothing. Return findings as concrete fixes for the owner.
- Compare code and structure with every viewpoint written in the conventions, not only layering and colocation, and do not stop at an absent warning.
- For violations no check detects, propose a msch check that would detect them in every repository.
- For violations that are hard to detect mechanically, propose the refactor: create the slice, regroup into a shape that scales, merge duplicated pieces.
- Conflicts with other threads touching the same files are not a reason to leave a finding out. Name the thread and send the finding there.
- Judge every repository against every item of the project checklist as well, using [`check`](../project-checklist/usecases/check.md), and do not thin out the items or the repositories. Decide the targets from the repositories that exist now: every repository of the owner that is neither archived nor a fork.
- For each item judged insufficient, name the mechanism that let it pass: an msch check, a convention or a skill rule that either did not exist or did not work. Propose the fix on that mechanism first. Fix a mechanism that did not work instead of adding another beside it, and attach the repository's own concrete fix to the same finding.
- When an item could not be checked, say which item and why at the head of the report. A silent gap looks the same as a satisfied item.
