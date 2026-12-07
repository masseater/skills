# oneshot-prompts

This plugin collects one-shot prompts across four levels of direction granularity, paired with isolated run results across multiple models.

- `results/` stores only runs executed in an isolated `claude -p` invocation, never runs contaminated by the caller's active environment.
