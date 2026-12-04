# AGENTS.md

Claude Code plugins live in `plugins/<plugin>/`. Hooks and scripts are TypeScript that Node.js runs as is, written with Effect, with tests next to each module.

Follow `mstyle`, which routes each kind of task to its playbook and the principles it rests on.

Run `./node_modules/.bin/vp check` for format, lint and types, and `vp test run <file>` in the plugin directory for a test.

Principle changes collect in one open pull request, and the owner merges it after reading them together; agents do not merge it. (owner)
