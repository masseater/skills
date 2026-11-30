# Compare every repository with the conventions

A repository can pass every warning and still be shaped wrongly: no warning asks for a slice that should exist or a layout that will not scale. Every repository must match every viewpoint of the conventions, and what is not detected mechanically has either a check proposed for it or a refactor.

- Compare code and structure with every viewpoint written in the conventions, not only layering and colocation, and do not stop at an absent warning.
- For violations no check detects, propose a msch check that would detect them in every repository.
- For violations that are hard to detect mechanically, propose the refactor: create the slice, regroup into a shape that scales, merge duplicated pieces.
- Conflicts with other threads touching the same files are not a reason to leave a finding out. Name the thread and send the finding there.
- Judge every repository against every item of the project checklist as well, using [`check`](../../project-checklist/usecases/check.md), and do not thin out the items or the repositories. Decide the targets from the repositories that exist now: every repository of the owner that is neither archived nor a fork.
- For each item judged insufficient, name the mechanism that let it pass: an msch check, a convention or a skill rule that either did not exist or did not work. Propose the fix on that mechanism first. Fix a mechanism that did not work instead of adding another beside it, and attach the repository's own concrete fix to the same finding.
- When an item could not be checked, say which item and why at the head of the report. A silent gap looks the same as a satisfied item.
