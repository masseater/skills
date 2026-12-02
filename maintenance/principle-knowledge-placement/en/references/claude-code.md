# Claude Code

As of 2026-12-01, from https://code.claude.com/docs/en/memory.

- **Memory**: auto memory at `~/.claude/projects/<project>/memory/`, with one topic file per memory and an index `MEMORY.md`. It is machine-local, and files are not shared across machines or cloud environments. `<project>` comes from the git repository, so all worktrees share one directory. `autoMemoryDirectory` in `settings.json` changes the location.
- **Repository**: `CLAUDE.md` and `.claude/rules/`. `AGENTS.md` is read natively from v2.1.277, but only when no `CLAUDE.md` exists in the working directory or above it. Import it from `CLAUDE.md` with `@AGENTS.md` to keep one file.
- **Mechanism**: hooks run as shell commands at fixed events and apply whatever the model decides. Settings rules such as `permissions.deny` are enforced by the client.

Limits and fields:

- Only the first 200 lines or 25KB of `MEMORY.md`, whichever comes first, load at session start. Topic files load on demand. Keep one line per entry in the index.
- A memory file starts with YAML frontmatter. `type` takes `user`, `feedback`, `project` or `reference`. Claude Code writes `modified`, an ISO 8601 time, itself. Put `kind` and `authority` in the frontmatter as extra fields, and put `next-home` and `exit` in the body.
- Target under 200 lines per `CLAUDE.md`. Imports do not reduce the context cost.
- The documentation says `CLAUDE.md` and auto memory are context and not enforced configuration. A rule that must hold is a hook or a settings rule.
- Memory files are exempt from the transcript cleanup of `cleanupPeriodDays`.
- Auto memory is off in sessions that another Claude Code session started and in background sessions. Check the `/memory` toggle before relying on it.
