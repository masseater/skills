---
name: suggest-workspaces
description: >
  Use when the kogane Claude Code plugin adds a "kogane:" list of existing workspaces
  and installed dependencies to a prompt, when installing or troubleshooting that plugin, or when writing the package.json
  description that kogane matches prompts against.
---

# suggest-workspaces

kogane adds a short list of existing workspaces and installed dependencies to a prompt when their `package.json` `description` is close to what the prompt asks for.
It reads the dependencies that the root and each workspace list directly, from `node_modules`.
The list starts with `kogane:` and names each entry with its kind (`workspace` or `dependency`) and its absolute directory.

## Act on a suggestion

1. Read the suggested workspace's AGENTS.md or README, or the dependency's README and the skills it bundles, before writing new code for the task.
2. Use or extend that workspace, or use that dependency, when it covers the task.
3. Do not say a tool does not exist while a suggestion may provide it.

A suggestion is a lead, not a verdict. When a suggestion does not fit, carry on without it.

## Write descriptions kogane can match

kogane compares the prompt only with the `description` field.
Write it as one sentence that says what the workspace does, in the words someone asking for it would use.
A workspace or dependency without a description is never suggested.

## Install

```sh
claude plugin marketplace add masseater/skills
claude plugin install kogane@masseater
```

The first prompt starts the background server and gets no suggestion.
The server downloads the model (about 200 MB) once and keeps it loaded, using about 1 GB of memory, until 30 minutes pass without prompts.
It saves the vectors of descriptions in `${CLAUDE_PLUGIN_DATA}/vector-cache.sqlite`, so a restarted server embeds only new or changed descriptions.

## Troubleshoot

- No suggestion ever appears: check that `${CLAUDE_PLUGIN_DATA}/endpoint.json` exists after the first prompt. `CLAUDE_PLUGIN_DATA=<dir> node hooks/serve.ts` run by hand in the plugin directory shows why the server stops.
- A workspace is never suggested: check that its `package.json` has a `description`.

This skill describes [`hooks`](../../hooks), [`plugin.ts`](../../plugin.ts) and [`README.md`](../../README.md).
