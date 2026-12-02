# AGENTS.md

This repository holds the agent skills shared by masseater's repositories. The root is a Claude Code plugin marketplace.

Follow `mstyle`, which routes each kind of task to its playbook and the principles it rests on. Each skill's `description` says when to load it, including the ones for creating a skill and for writing prose.

## Tech stack

The base stack is Markdown skills, TypeScript that Node.js runs as is, and Vite+.

## Commands

```sh
vp exec skills-ref validate plugins/<plugin>/skills/<name>   # validate frontmatter and layout
vp dlx skills init <name>                   # scaffold a SKILL.md
./node_modules/.bin/vp run verify           # msch's checks; the pre-push hook runs it
./node_modules/.bin/vp run ci               # verify, plugin tests and manifest validation; the ci workflow runs it on each push to main
./node_modules/.bin/vp test run --since-last-run   # after a change, only the tests the change affects
```

There is no build or lint. Tests do not run before a push: the `ci` workflow runs them on main. msch needs Node.js 26 or later. After changing a skill, pass `skills-ref validate` and check that referenced files exist. No skill names another skill: each skill's `description` says when to load it, and a SessionStart hook of `mstyle` tells the agent to read `mstyle` with the Skill tool, while a PreToolUse hook blocks every other tool until it does. msch checks that no skill names one, except the skill whose frontmatter says `metadata.role: index`, which is `mstyle`.

## Rules

- Build every check of the repository, such as convention checks on skills and plugins, into msch. Do not create checks anywhere else. The tests under `plugins/` only run Claude Code itself (`claude plugin validate`, `install`, `details` and `test`), which msch does not.
- Write docs, commit messages and PR bodies in Japanese. AGENTS.md is the exception and is written in English.
- Create a branch, open a PR and squash-merge it. Do not use mergify. After merging, recreate the branch from main.
- Pitfalls and background that agents found while working live in a plugin of their own, apart from the principles. Agents write them and squash-merge their own PR without asking the owner for review, and add no mark for a human to look at. Agents change a `principle-<name>` skill only when the owner and an agent write it together; when an agent finds that a principle does not fit a case, it leaves the principle as it is and records the case in that plugin. (owner, 2026-12-02)

### Concepts and the entry point

The principles live in a plugin of their own, the principles plugin, which only the owner changes. Everything an agent needs to act on them lives in the `mstyle` plugin, which agents change and merge freely. `mstyle` stops work when the principles plugin is not enabled, so install both.

| Kind | Where it lives | What it holds | How it loads |
| --- | --- | --- | --- |
| Entry point | the `mstyle` skill (`metadata.role: index`) | the tech stack, the boundary between building and borrowing, and the table that routes each kind of task to its playbook | a SessionStart hook tells the agent to read it with the Skill tool at the start of every session, after `/clear` and after compaction, and a PreToolUse hook blocks every other tool until the agent has |
| Principles | one `principle-<name>` skill per principle, in the principles plugin | one policy that applies across every domain, the reason for it, and the situations it covers in its `description`; no procedures | the model picks one from its `description`, and each playbook names the ones it rests on |
| Playbooks | `playbooks/` of the entry skill, one per kind of task | the principles it rests on and steps the agent copies into its task list as they are | the entry point routes to one |
| Methods | `methods/` of the entry skill | lists of means and when to choose each, details of steps, facts about repositories and tools | the steps of a playbook link to them |
| Domain skills | one skill per domain, with procedures in `usecases/` and details in `references/` | the standards of one domain and the procedures of its tasks | the model picks one from its `description` |
| Owner entries | `do-<name>` skills with `disable-model-invocation: true` | an entry whose typing a hook acts on, and a pointer to the skill and use case that do it; a one-line request is typed by the owner, never made a skill | only when the owner types the slash command |

A policy that applies to every domain is a principle. How to carry it out is a playbook, and the means to choose from are a method; neither belongs in a principle.

Only the owner changes a principle. An agent changes anything in the principles plugin only in a session the owner opened with `/do-principle`, and every commit that changes a principle carries an `Owner-Said: <the owner's words>` trailer. The PreToolUse hook of the principles plugin denies any change to the plugin and such a commit outside that session, and msch fails a change to a principle whose branch has no such trailer. A principle that holds for one directory only, such as a repository, an app, a package or a directory under them, lives in a `PRINCIPLE.md` in that directory, and a plugin of its own makes the agent read it and guards it the same way. An agent that finds a fact at odds with a principle records it as a lesson and goes on. History, pitfalls, playbooks and methods are the agent's to write and merge without review.

### Skills

Put each skill in its own `plugins/<plugin>/skills/<name>/`, with `name` equal to the directory name. One document holds one kind of content.

- `SKILL.md` holds why the skill is needed, the state it aims for, and its rules. It links each procedure from a `ユースケース` section.
- `usecases/` holds procedures.
- `references/` holds references specific to particular repositories or environments, and the details of rules.

`metadata.derived-from` lists only the URLs of sources whose content was taken in and adapted, as permalinks pinned to a commit. Link sources that were only read or are cited as grounds from the body.

#### Maintenance

A skill directory holds only what a model needs while it uses the skill: `SKILL.md`, and the `usecases/`, `references/`, `assets/`, `examples/` and `scripts/` that using it requires. Loading a skill puts everything it links into the context of a model that is only using it, so how to update the skill, scripts that regenerate its files and the history of decisions do not belong in it.

- There is no `maintenance/` directory. A note that only says "read this before changing the skill" is never read, so maintainer context goes where something fires it: a step a machine can do becomes a msch check, a hook or a task in the repository that owns what the skill describes, such as the screenshots in masseater.dev's `libs/ui-gallery` that its `verify` keeps current; history and pitfalls go where agents record pitfalls (see Rules); a tool that the agent runs while working is a skill of its own with the tool in its `scripts/`.
- Scripts that the model runs while using a skill stay in the skill's `scripts/`, and so do their tests, because msch's `colocated-test` requires a test next to the module it tests.
- msch's `skill-maintainer-context` check fails on build project files, scripts that write beside themselves and headings about maintaining or regenerating the skill inside a skill directory. It cannot see prose, so keep update procedures out of `SKILL.md` and `usecases/` yourself.

### Plugins

Put each plugin in its own `plugins/<plugin>/` with a `package.json`, a `README.md` and a `plugins/<plugin>/.claude-plugin/plugin.json`. msch generates the marketplace manifest from them, so do not edit it by hand. Do not set `version` in `plugin.json`: Claude Code keys the installed copy and its updates on the version, so a fixed one leaves every installed copy, including cloud sessions, on the old skills and hooks forever, while without it the commit SHA is the version and each commit updates them (measured 2026-11-28). msch's `plugin-layout` check enforces it. Each plugin README's `## スキル` table is generated from the skills' frontmatter by msch's `readme-skills` check: after adding, renaming or re-describing a skill, run `vp exec msch` and commit the rewritten README. Lists of names that people or models read are derived the same way. Hooks and scripts are written in TypeScript that Node.js runs as is (code that works once type annotations are stripped).

#### Shared code

A plugin is installed on its own, and a symlink cannot reach outside it (claude.ai upload rejects symbolic links), so code that two plugins both need is the `plugin-kit` subpath of the npm package `@r_masseater/masseater-utils`, which masseater/ecosystems publishes from `libs/masseater-utils`.

- List `@r_masseater/masseater-utils` in the plugin's `package.json` `dependencies` with an exact version, import from `@r_masseater/masseater-utils/plugin-kit`, and commit the text `bun.lock` that `vp exec bun install` writes in the plugin directory. When Claude Code caches a plugin, it installs the dependencies from `package.json` and a supported lockfile (`bun.lock` or an npm lockfile; not `bun.lockb`, `pnpm-lock.yaml` or `yarn.lock`). Only registry packages at exact versions install.
- msch's `plugin-dependencies` check (0.90.0 and later) installs only `package.json` and `bun.lock` into a temporary copy of each plugin that has dependencies and fails when `vp exec bun install --frozen-lockfile` fails or a plugin source imports a package that is not installed. A dependency of a dependency that is only an optional peer counts as not installed.
- Put code in `masseater-utils/plugin-kit` when a second plugin needs it. Code that only one plugin uses stays in that plugin. When two functions in different plugins do the same job, move one to `masseater-utils/plugin-kit` and call it from both. Do not record a function as an intentional duplicate.
- A mod's hooks module can import only its own files by relative path and `claude-code`, so a mod cannot use `masseater-utils/plugin-kit`. Code a mod needs stays in the mod.

#### What a plugin is for

A plugin exists to lower the owner's cognitive load: what the owner has to read, keep in mind and type by hand.

- Judge a design by whether that load drops, not by whether the output matches a style. A style is one means and is replaced when another means lowers the load more.
- Design for how the owner actually reads and works, including the UI the output lands in and what the owner is doing while waiting.
- When the owner repeats an instruction by hand, make the harness do it with a hook, a mod or a check, instead of adding prompt text that a model may skip.
- Support only Claude Code and claude.ai. Do not add branches or fallbacks for other agents or tools.
- Use the features of Claude Code and claude.ai to the full before building a mechanism of your own. Read the current documentation each time, because the features change every week.
- A plugin calls models through two paths only: `claude -p`, and a decision model through Cloudflare AI Gateway. A decision model judges and a generating model writes, so do not substitute one for the other.
- A plugin works for anyone who installs it. Do not make it depend on the owner's own MCP servers, Workers or accounts. A plugin that calls a decision model reads the user's own Cloudflare account ID and API token from its `userConfig`, with the token marked `sensitive`.

#### Mods

A plugin whose `plugins/<plugin>/hooks/hooks.json` lists `modules` is a mod: a hooks module that runs inside Claude Code. `cogload` is one. Read Claude Code's `plugin-authoring` skill before changing a mod, because the mod API changes between releases. Check a mod with `claude plugin validate plugins/<plugin>` and `claude plugin test plugins/<plugin>`. A mod's tests sit directly in its `hooks/` and run on Claude Code's own test runner, so `vp test run` skips them and `plugins/mods.test.ts` runs them.

- A decision model in a mod selects and never rewrites, and the mod shows the original whenever the call fails, the token is missing or the model is unsure. A question the owner never sees costs more than an extra line.
- Each file that reads or writes mod state defines its own `atom`, because `claude plugin validate` reads state keys from the file that uses them.
