# sweep

Run fallow similar-code across all checked-out repositories and get every similar pair, inside one repository or across two.

```bash
node ${CLAUDE_SKILL_DIR}/scripts/sweep.ts --repos <parent directory of the checkouts> --out <result.json> [--budget-minutes <n>]
```

- The first run installs the pinned `fallow` and the local model if the session-start hook has not finished yet, so it may take several minutes.
- Embedding is the cost: about 0.3 seconds per function on a cold cache, and fallow keeps nothing from a run that was killed. The script therefore first embeds every repository in parts of about 300 functions, one fallow run per part, so a part that stalls loses minutes and every finished part stays cached (the cache is keyed by the work directory, which does not change, and by function content, not by layout). After that every comparison run reads vectors and takes seconds.
- It then tries all repositories as one root. If that root reaches fallow's function limit, it falls back to pairs of units (a unit is a repository or, after a split, a directory of one), and splits the larger side of a pair by directory until each part fits. The parts of one repository are compared with each other as well, so pairs inside a repository are found. It counts functions once per directory and adds the counts, instead of probing every candidate again. It seeds each root with all of its files, so that every pair is compared, and it reruns a part until the embedding is complete.
- `--budget-minutes` (default 150) stops the run between parts. What was not reached is listed in `skipped`, and `complete` is false.
- `result.json` is written at the start and after every part, so a run that is killed still leaves what it found. It has `complete`, `finished` (false while the run is still going or was killed), `elapsedMinutes`, the `roots` compared so far, `unresolved` parts it could not shrink, `failedPhases`, `skipped`, and `pairs` (sorted by similarity, each side with `path`, `name` and lines). A non-zero exit code means `complete` is false.
- `fallow similar-code` ignores tests, fixtures, patches, generated files, `dist` and vendored code. The paths in `pairs` start with the repository directory name, and both sides of a pair may start with the same one.
