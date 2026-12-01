# Sort an existing memory store into homes

A store built without homes holds decisions, rollout status, traps, procedures and incident detail in the same notes, so each note needs several homes and no single move places it.

The store holds only pointers, pending entries and observations, and every other fact is at its home. Every owner marker that existed before exists after.

1. Count the notes and the index size. These are the baseline.
2. Read every note. Split it into single facts and label each by authority and by kind: decision, rollout status, derivable fact, tool trap, environment fact, procedure, incident, pointer.
3. Give each fact a home with the questions in the skill. Facts that sources already show, and incident details whose fix is in code, go nowhere.
4. Group the facts by destination repository. Write each group through one pull request, so one repository changes in one place.
5. Delete each memory entry after its pull request is merged. While it is open, keep only a pointer to it.
6. Keep what cannot move as entries with a next home and an exit condition.
7. Rewrite the index as a routing table plus the entries still waiting.
8. Count the notes and the index size again and compare them with the baseline. Check that every owner marker from before the migration exists after it.
