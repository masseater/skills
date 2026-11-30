---
name: retrospective
description: Review the last day's threads, the owner's corrections and red mains to find problems that happened more than once, and send the coordinator one concrete measure for each. Use when the daily retrospective scheduled task fires or the owner asks for a retrospective.
---

# retrospective

## Why this skill exists and the state it aims for

This skill exists because a thread sees only its own task. A thread that hits a problem fixes that occurrence and ends, and the next thread meets the same problem fresh. That this is the second or third time exists only in the owner's memory, so the owner ends up saying the same correction again. An agent that is asked to prevent recurrence also tends to add a new mechanism next to the one that already failed to prevent it, so mechanisms multiply while the problem stays.

The state this skill aims for is that a problem that has happened twice does not happen a third time, and the owner does not repeat a correction. A measure that failed to hold is changed in place and is never joined by a second one.

## Rules

- Before anything else, list the project's threads. If another thread titled `日次振り返り` is neither resolved nor finished, the previous run is still going: resolve this thread and stop. Two runs would send the same finding twice.
- Read what happened since the previous run (the start of the previous thread titled `日次振り返り`, or the last 24 hours when there is none): the owner's messages in the project chat and in every thread, the threads and pull requests about a red main, and the pull requests merged across the owner's repositories. Do not read progress reports for their own sake; they say what a thread did, not what repeated.
- Take the view from above the individual threads. The ideal state is the one the hub describes: its target state, its five principles and the completed stack. Do not define a second one. Judge where the current state differs from it, and propose a change for each difference. Propose rebuilding the whole current state from scratch when that is the right fix: each thread fixed only its own occurrence, so only this view can see that the cause is the structure itself.
- A recurrence is the same cause appearing twice or more, or a point on which the owner corrected or repeated an earlier instruction. Group by cause, not by symptom: two red mains with different error messages from the same kind of change are one recurrence. A problem that happened once is not a finding. Its owning thread fixed it, and a measure for a one-off adds machinery for something that may never return.
- For each recurrence, first look for a measure that already exists for it: a rule in a skill, a check in msch, a hook, a standing rule in the project memory. If one exists, it failed to hold, so find out why (it was not read when the work happened, it is a judgment where a check could decide, it looks at the wrong place) and change that measure. Do not add a second one beside it, because two measures for one problem drift apart.
- When none exists, choose the first layer that works: remove the cause in the tool itself; otherwise a deterministic check inside a verify that already runs (an msch rule, put in by the procedure in [move-criteria-to-msch](../repo-conventions/usecases/move-criteria-to-msch.md), a test, a hook); otherwise a rule in the skill that is read at the moment of the work, with its reason. A check cannot be skipped by a model and a rule can.
- Do not propose a new scheduled task, routine or periodic check as a measure. When something breaks, fixing the thing is the measure; machinery built to notice the breakage costs more than it saves.
- Write no code. For each recurrence, send the coordinator one message through `message_coordinator`, in Japanese and under 2000 characters: what repeated, with links to the threads and pull requests; which existing measure failed, or that there was none; and the measure as one concrete instruction for an implementation thread. The instruction says that the pull request body must state the problem and where it repeated, because the simplification run later judges the measure from that.
- Never message another thread directly. Ask the coordinator for a new thread when the work has no owner.

## Finished state

- Every recurrence in the period was sent to the coordinator with its measure.
- This thread holds one line: the recurrences sent, by what repeated, or that nothing repeated. If a source could not be read, the line starts with that source and the reason, because a silent gap looks the same as a quiet day.
- The thread is resolved.
