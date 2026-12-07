# AGENTS.md

Claude Code plugins live in `plugins/<plugin>/`. Hooks and scripts are TypeScript that Node.js runs as is, written with Effect, with tests next to each module.

Follow `mstyle`, which routes each kind of task to its playbook and the principles it rests on.

Run `./node_modules/.bin/vp check` for format, lint and types, and `vp test run <file>` in the plugin directory for a test.

Principle changes collect in one open pull request, and the owner merges it after reading them together; agents do not merge it.

A mod, a hooks module that `hooks/hooks.json` lists under `modules`, imports only its own files and `claude-code`, so it imports a package such as Effect from `vendor/<package>.js` beside it. The root task `mod-vendor`, which `verify` runs, bundles the names the mods import out of the installed packages into `vendor/`, unminified, and fails until the result is committed or when a file passes the 1 MiB or a mod the 8 MiB that Claude Code reads. `prepare` runs the root task `mod-types`, which writes the `claude-code` declarations of the installed `@anthropic-ai/claude-code` to `.claude-plugin/types/claude-code/index.d.ts` of each plugin with a mod.
