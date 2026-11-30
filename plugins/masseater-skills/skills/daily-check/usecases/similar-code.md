# similar-code

Copied code is rejected by verify, but similar code cannot be: two functions may look alike without being identical, so no gate can reject them. Similar code means an abstraction is missing, and a verdict file that calls a pair intentional hides the missing abstraction. No similar-code candidate may remain and no repository may keep a verdict file.

- Follow the similar-code step of [the repeated-corrections sweep](../../repo-conventions/usecases/sweep-repeated-corrections.md) for each repository: candidates come from `fallow similar-code`, and each is read with `inspect`.
- For each candidate, name the abstraction that is missing and the API that fits every caller. Do not propose a verdict, and do not call a similarity intentional.
- List every `similar-code-verdicts.json` in the repository as a file to delete once its candidates are merged.
- End the instruction with a rerun of `fallow similar-code` that lists no candidates.
