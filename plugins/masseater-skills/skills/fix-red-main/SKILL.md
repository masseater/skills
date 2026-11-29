---
name: fix-red-main
description: Bring the main branch of masseater.dev, ecosystems or ai-produced back to a green verify after the CI failure notice arrives, with one fix per failure. Use when a request says that a repository's main verify failed.
---

# fix-red-main

## Why this skill exists and the state it aims for

This skill exists because a red main blocks every merge behind it, and until now several actors fixed the same failure at once: a library update thread, a bot pull request from the autofix workflow, and a revert attempt. Two fixes for one failure collide, and a revert or downgrade only hides the cause until the next update brings it back. A timer that looks for red main every hour was added to catch what these missed, and it started a new thread every hour whether or not anything had failed.

The same collision happened again on 2026-11-29: three threads fixed the same import in one app, and two pull requests that each fixed a duplicated constant landed together and broke main a second time, because each thread saw the red main and none looked at the others.

The state this skill aims for is one path. The failed verify run on main tells the credential broker, the broker queues a request, and the request starts this skill. There is no timer. Each red main has exactly one owner, the one thread that fixes it, and for each failure exactly one pull request fixes the cause, and main returns to green.

## Rules

- The only trigger is the request that says `<repository> の main の verify が失敗した` with the failed run URL. Do not poll for red main and do not add a scheduled task for it.
- Read the failed run, its failing jobs and their logs. The `verify` workflow runs on pushes to main and on a daily schedule. Pull request branches have no verify of their own, so never read them and never add a check that runs verify before a merge.
- A red main has exactly one owner. Before editing anything, find out whether another thread or pull request already owns this failure, with these three reads: the open pull requests of the repository, newest first, with the files each one touches; the project's threads that started in the last 2 hours with a red-main title or request (`list_threads` with `since`); and the commits that landed on main after the failed run. Compare by the failing job and message, by the file and symbol that break, and by the files the open pull requests touch. If a pull request or thread owns it, send it the run URL and the failing job through `message_coordinator`, and stop: do not open a second fix, do not start a new thread, and do not push to its branch. A failure that is already being fixed by a pull request younger than 60 minutes needs nothing more. Two requests that arrive at once for the same failure are decided by the older run URL: the thread of the older request owns it and the other stops.
- Before pushing the fix, read main again. When a commit that landed after you started already touches the same files or removes the failure, drop your fix and report that main was fixed by that pull request. Two fixes for one failure, even two correct ones, can break main together when each adds or removes the same line.
- The queue lands waiting pull requests together, so one red verify can come from any of them. When the request lists the pull requests the queue landed just before, find the failing one by bisecting that commit list. If an earlier fix already cleared that batch, so that the failing job passes at the listed commits or the failure comes from a later commit, do not bisect the listed batch: bisect from the last commit whose verify run on main was green to the failed run's commit instead. Bisect by this procedure: check out the middle commit, run the failing job's check, and halve the range until one commit is left. Fix that one commit's cause and leave the others alone. Do not revert the whole batch.
- Fix the cause. Never fix by reverting the commit, downgrading a dependency, turning a lint rule off, skipping a test, or adding an export or workaround that only silences a check. Design the proper API when a rule shows a bad abstraction.
- Open one pull request for the failure, and let the merge queue take it. If the pull request that should fix it is stuck (a conflict, a failed check, left the queue), remove the cause of the stall, and do not close a pull request that another thread opened. Tell its thread through `message_coordinator`.
- If you cannot fix it because it needs a permission, an outside change or an owner decision, send what blocks it and the one step the owner has to take to the coordinator through `message_coordinator`.
- End with one line per repository in the thread: green, being fixed by an existing pull request, fixed by a new pull request, or could not fix, each with the run URL and the pull request URL. If the run or its logs could not be read, start the line with what could not be read and why. Then resolve the thread.
