---
name: push-idle-threads
description: Find every idle unresolved thread of the project, push it to continue or to finish, and make sure finished threads resolve themselves. Use when the scheduled idle-thread check (every 30 minutes) runs.
---

# push-idle-threads

## Why this skill exists and the state it aims for

This skill exists because a thread session wakes only when an event reaches it, such as a message, a pull request event or a scheduled reminder. A thread that ends its turn while work remains, with nothing subscribed and nothing scheduled, never wakes again, and nobody sees it stop. A thread whose work has ended but that was never resolved is the same loss from the other side: it keeps the review-ready, working or done label, and the owner has to read it to learn that nothing is left. The owner does not read progress, so a stalled or an unresolved finished thread costs the owner time only when the result fails to arrive or the list cannot be trusted.

The state this skill aims for is that every unresolved thread is in exactly one of three conditions: working, waiting on the owner, or waiting on an event that will wake it. A thread with nothing left is resolved.

## Rules

- The only trigger is the scheduled task `push-idle-threads`, which sundries starts every 30 minutes from its code definition (`apps/sundries/src/shared/config/schedules.ts` in masseater.dev). Do not poll, do not add another scheduled task or routine for this check, and do not route it through the external request queue. If several runs overlap, the later one only reports that another pass is running and ends.
- Look at every unresolved thread, not the first page. `list_threads` returns the most recently started threads first, so follow `next_cursor` until it is absent, with the largest page size, and read each row's `resolved` field: a row with `resolved: true` is finished and skipped, whatever its `state`. An unresolved thread in any state counts, including `done`, `review_ready`, `blocked`, `failed` and `stopped`.- A thread is idle when it is unresolved, its `last_activity_at` is older than 30 minutes (the interval between passes) or its `state` is `done`, and it is not waiting on the owner. A `working` thread with recent activity is not idle.
- Read the thread's last messages (`read_thread`, newest first, a few) before judging it, and put it in one of these conditions:
  - Waiting on the owner: its last message asks the owner for a decision, a visual check or an action, or its status is `blocked` or `need_input`. Leave it alone and do not send the owner a reminder.
  - Waiting on an event that will wake it: a subscribed pull request, a scheduled reminder or a stacked pull request that is still open. Leave it alone when the wait holds.
  - Finished: the work is done, a pull request merged, a result was delivered, or it is a relay thread such as "外部からの依頼を受け取る" that handed its request on. Tell it to resolve itself.
  - Stalled: work remains and nothing wakes it. Tell it to continue, and to make something wake it.
- Push each idle thread once per pass with one instruction that names the condition it was judged in: why it looks idle, then either continue the work or resolve itself. When the thread waits for an event, it says which one and makes sure something wakes it (a pull request subscription, a scheduled reminder, or a stacked pull request instead of waiting for another pull request).
- Send the push with `message_thread`. When the harness refuses it because this thread's work does not depend on the target, send one `message_coordinator` message listing every thread id with its condition and its instruction, and the coordinator forwards each through `message_thread` in the same turn.
- Resolve only your own thread. Do not resolve another thread's work yourself and do not close its pull requests; a finished thread resolves itself, and the next pass confirms that it did.
- A push that went unanswered is a finding. When the thread's newest message is still the push of an earlier pass, and the thread is still unresolved, report it through `message_coordinator` by name with the number of passes it has stayed silent, so the coordinator can restart it. Do not push the same thread a third time.
- Report the pass to the coordinator only when it has something to act on: threads it must forward, or threads that stayed silent. Do not report the pass to the owner, and when nothing is idle, end the run by resolving your own thread without a message.
- Resolve your own thread when the pass is done.
