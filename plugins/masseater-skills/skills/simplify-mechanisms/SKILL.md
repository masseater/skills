---
name: simplify-mechanisms
description: Review the skills, repository checks, scheduled tasks, hooks and workflows as a whole, including the measures added recently, and find those that can be deleted, merged or made much simpler without losing what they prevent. Use when the daily simplification scheduled task fires or the owner asks to simplify the mechanisms.
---

# simplify-mechanisms

## Why this skill exists and the state it aims for

This skill exists because every problem is answered by adding something: a rule, a check, a task. Nothing is asked to remove. Each addition is judged alone and looks cheap, but the sum is not: two mechanisms cover the same rule and drift apart, a check guards something that no longer exists, a sentence in a skill stays after a check started to enforce it, and a skill grows until a model that reads all of it follows each part less. No thread owns the whole, so no thread is placed to notice, and the mechanisms that were added to prevent problems become a source of them.

The state this skill aims for is that every mechanism exists for a problem it still prevents, no problem is covered twice, and each is covered in the simplest form that does the job. The measures added after a recurrence are held to the same standard as every other mechanism.

## Rules

- Before anything else, list the project's threads. If another thread titled `仕組みのシンプル化` is neither resolved nor finished, the previous run is still going: resolve this thread and stop.
- The scope is what makes the system work: skills, msch checks and their configuration, scheduled-task definitions, hooks, CI workflows, tools and scripts, across the owner's repositories. An application's own code and the project memory are out of scope; they have their own upkeep.
- Read each mechanism as it stands on main, not as a diff. Take everything added since the previous run first, because it has been judged least, then the mechanisms in the order of their last change, oldest first. A mechanism nobody has touched for the longest time is the most likely to have lost its reason, and the order needs no record of earlier runs.
- Decide from facts, not from how the mechanism reads: whether anything still uses the entry (search the owner's repositories), whether another mechanism already covers the same rule (a sentence in a skill that a check enforces is the clearest case), whether the thing it guards still exists, how often it fires and how often that was wrong, and what it costs, in CI time or in lines read by every session.
- The absence of a recurrence is not a reason to remove a measure. A measure that works looks like nothing happening, so the reason must be that its cause is gone, that something else covers it, that it fires wrongly, that it costs more than the recurrence it prevents, or that a simpler form does the same job.
- Behavior stays. For each mechanism you would delete or merge, name the problem it prevents and the mechanism that still prevents it after the change. When you cannot name both, leave it alone.
- Add nothing. A gap you notice is reported to the coordinator as one line with its evidence and is not filled by this run; adding is done after a recurrence, not by this run, and a run that both adds and removes cannot be judged.
- Report every finding the run reaches, the largest reduction first, with no cap per run. Each finding becomes its own pull request through the merge queue, and a red main is bisected and fixed fast, so a cap only lets the debt pile up.
- The scope includes structural consolidation, not only small deletions: merging whole skills, splitting or restructuring a skill that has grown, folding several mechanisms into one. Propose it as one finding with the whole target structure.
- Write no code, and do not wait for the owner's go: the owner decided that improving their own tools proceeds without asking. For each finding, send the coordinator one message through `message_coordinator`, in Japanese and under 2000 characters: the mechanism and its path, the facts that show it is unneeded, exactly what to delete or merge into what, and the mechanism that keeps preventing the problem. The coordinator starts the implementation thread.
- Never message another thread directly.

## Finished state

- Every finding of the run was sent to the coordinator with the facts behind it.
- This thread holds one line: what was found, or that nothing could be simplified without losing a protection. If a source could not be read, the line starts with that source and the reason.
- The thread is resolved.
