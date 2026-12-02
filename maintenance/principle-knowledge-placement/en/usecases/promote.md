# Move entries to their next home

Memory only grows, because each session adds entries and none has a reason to remove one. A tidy pass that only shortens text merges owner decisions into each other and drops reasons.

Every entry is either at its home, or in memory with a next home and an exit condition, and no owner decision is lost.

Re-read the index and each entry just before you change it, because many sessions write to the same store. Change only the entries you promote.

1. List the entries. For each, read its authority, next home and exit condition.
2. Split each entry that mixes kinds into single facts.
3. Check each exit condition against reality: the blocker, the second occurrence, the date or the upstream fix. When it holds, follow the record use case to write the fact at its next home.
4. Delete an entry the moment the change that writes its new home is merged. While the change is open, replace the entry with a pointer to the change.
5. Search the store for facts that already exist at a home, and delete them even if another session moved them.
6. Handle entries without a next home or exit condition by authority.
   - Owner decision: assign a home and write it there. Never delete it.
   - Derived or observed: delete it when sources already show it, or when it has no use. Otherwise give it a home.
7. Rewrite the index to one line per entry within the read limit.
8. Report the deleted entries next to their new homes.
