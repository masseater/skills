# knowledge-placement

An agent writes what it learns to the nearest store, and the nearest store is memory. Memory is read as context and nothing enforces it, so a rule that lives only there works in one tool, and only when the model reads it. Nothing in memory has to leave, so it only grows. Every time someone tidies and shortens it, entries merge, and the owner's decisions, which exist nowhere else, are dropped without anyone noticing.

Every piece of knowledge lives in the one home where it takes effect. A machine applies what a machine can decide. Judgment lives in text next to the work it guides. Memory holds only what waits for a home, and each entry says where it goes next and when. No owner decision disappears without the owner's word.

## The four homes

- **Session**: the knowledge is true only until the current task ends. It lives in the conversation. The reason for a change goes into its commit message or pull request body.
- **Mechanism**: a machine applies it the same way every time. The forms are a repository check, a git hook or CI job, a command, a scheduled task, and an agent hook, which is only for an event that exists inside one agent. Pick the form with the least judgment. The error message of a check says how to fix the problem and why, and it replaces the sentences that described the rule.
- **Repository**: applying it needs judgment, and it stays true past the task. `AGENTS.md` holds facts that every session in the repository needs. A skill holds rules and procedures that span repositories. `maintenance/` holds how to update a skill or a tool. Instructions that live outside any repository, such as project instructions, have their source in a file here and a command renders them. A private repository holds the owner's private life.
- **Memory**: the knowledge must outlive the session but cannot reach its home yet. It is one file per entry in the memory store of the tool in use.

## Choosing a home

Ask in order and stop at the first yes. Mechanism comes before repository because a model can skip a rule it reads, but it cannot skip a check that fails. Memory comes last because nothing enforces it.

1. Is it a secret, or can code, configuration, git history or the task tracker show it? Write it nowhere.
2. Does it matter only until the current task ends? Keep it in the session.
3. Can a machine decide or do it the same way every time? Make it a mechanism.
4. Does applying it need judgment, and is its home known and writable? Write it in the repository.
5. Otherwise write a memory entry.

Write at the moment you learn it, before the next step, because knowledge that waits for the end of the task is lost. If the home is known and writable, skip memory, because memory is never a shortcut around a pull request. When a machine could decide a rule but the mechanism cannot ship in this task, write the rule as repository text now and open the work that builds the mechanism at the same time. Split a note that mixes kinds before placing it: a decision, its rollout status and a trap each go to their own home.

## Who decided it

Every piece of knowledge has one authority, and the authority decides who may change it.

- **Owner decision**: only the owner changes it. It carries the owner's words, the date and the reason, and the marker `(owner, YYYY-MM-DD)` after the rule.
- **Derived**: any agent changes it when the evidence changes. It carries the evidence, such as a commit, a measurement or a URL.
- **Observed**: any agent changes it when the fact changes. It carries the date checked (`as-of`) and the source URL. Facts about software, services, prices and models are checked again before use when they are older than seven days.

Rules for owner decisions:

- An agent may move an owner decision to a stronger home. It never weakens or drops it. When two decisions overlap, keep the strictest condition and every reason.
- An owner decision lives inline with its rule. A second log would hold every rule twice, and the two copies would drift. A search for the marker lists all decisions.
- An answer about one case is not a standing decision, so it stays in the session. A correction from the owner is not an observation, so it goes to its home at once as a decision.
- A repository check fails a commit that removes an owner marker unless the commit carries `Owner-Decision-Moved:` naming the new place, or `Owner-Decision-Revoked:` quoting the owner's words that revoked it.

## What is never written

- Secrets. They live in secret stores.
- What sources already show: layout, file paths and past fixes.
- Progress logs. The reason for a change goes into its commit message.
- Guesses written as conclusions.
- The owner's private details and non-public affiliations in a public repository. Write them in general terms, or put them in the private repository.
- Agent memory copied into the owner's life records. Those hold only the owner's own words and data.

## Memory entries

Each entry is one file. The index keeps one line per entry and stays within the smallest read limit of the tools that load it. There are three kinds.

- **pointer**: one line saying where something lives, such as a dashboard URL or the repository that owns a topic. Pointers form the routing table.
- **pending**: the home is known but cannot be written now, because there is no access, the owner has not approved it, or another thread owns the file.
- **observation**: something noticed once. It becomes a rule when it happens a second time.

```yaml
name: long-runs-location
description: Long runs go to the cloud now; ask the owner again after 2026-12-17
kind: pending            # pointer | pending | observation
authority: owner         # owner | derived | observed
next-home: project instructions of this project
exit: the owner answers the question again after 2026-12-17
as-of: 2026-11-17
source: decision card answer, 2026-11-17
```

An entry without a next home and an exit condition is moved or deleted at the next promotion. One entry lives in one store: the agent's own memory for one project, or a shared memory over MCP when another project or tool needs it.

## Promotion

Knowledge moves from session to memory to repository to mechanism, and it may skip steps. It leaves a mechanism only when its exit condition holds, such as an upstream fix.

- **Session to a home**: the moment the agent learns it.
- **Memory to repository**: the blocker clears, or the observation happens a second time.
- **Repository to mechanism**: a machine can decide the rule, or the same correction happens twice.

Each promotion deletes the old copy in the same change, because two copies drift apart. A move out of memory is not finished until the memory entry is gone (owner, 2026-12-01).

- Delete the memory entry as soon as the change that writes its new home is merged. While that change is open, replace the entry with a pointer to it, and delete the pointer at the merge.
- Search memory for knowledge that already exists at a home and delete it, including entries another session moved.
- Safety rules for irreversible actions, such as publishing, deleting and paid usage, keep a short sentence after a check exists, because they do harm before any check runs.

## Use cases

- [`record`](usecases/record.md). Decide the home of something just learned and write it there.
- [`promote`](usecases/promote.md). Move entries whose exit condition holds to their next home and split entries that mix kinds.
- [`migrate-store`](usecases/migrate-store.md). Sort an existing memory store into homes.

## References

- [`claude-code`](references/claude-code.md). Read it when the tool in use is Claude Code.
- [`claude-ai`](references/claude-ai.md). Read it when the tool in use is claude.ai, with project memory or project instructions.
