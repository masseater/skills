# skills

This repository holds masseater's Claude Code plugins under `plugins/<plugin>/`. Follow `mstyle`, which routes each task to the relevant use case and underlying principles.

## Tech stack

Hooks and scripts are written in TypeScript with Effect and run directly on Node.js.

## Commands

- `./node_modules/.bin/vp check` checks formatting, lint rules, and types.
- Run a single test file with `vp test run <file>` inside that plugin's directory; test files live next to their modules.

## Rules

- Principle changes accumulate in a single open pull request for the owner to review and merge together; agents must never merge it.
- A mod (a hook module listed under `modules` in `hooks/hooks.json`) may import only its own files and `claude-code`, so external packages such as Effect are imported from a sibling `vendor/<package>.js`. The root `mod-vendor` task (run by `verify`) bundles the symbols that mods import from installed packages into `vendor/` without minification, with the type declarations they need stripped of comments, failing if the output is uncommitted, if any vendored file exceeds 1 MiB, or if the JavaScript a mod loads exceeds Claude Code's 8 MiB limit. Mods import each other as `./<name>.js`. `prepare` runs the root `mod-types` task, which writes the `claude-code` declarations from the installed `@anthropic-ai/claude-code` package to `plugins/<plugin>/.claude-plugin/types/claude-code/index.d.ts` for every plugin that defines a mod.
