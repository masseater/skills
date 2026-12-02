# claude.ai

As of 2026-12-01, from https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context, https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects, and the memory instructions of a project session.

- **Memory**: project memory. Each project has its own, and a project reads its own memory and account memory, never another project's. Deleting a project deletes its memory.
- **Repository**: project instructions are a field on the project page. Keep their source in a repository file and render it with a command. A person pastes the result.
- **Mechanism**: claude.ai has none inside it. Use repository checks, git hooks and CI.

Limits and fields:

- The help center states no size limit for project memory or project instructions.
- In a project session with file-based memory, each memory is one file with `name`, `description` and `metadata.type` frontmatter, and recall shows only the first 4KB of a file. Keep each file under 4KB including frontmatter, and the description to one line. `MEMORY.md` is the index.
- A person edits memory in Settings, under Your Claude, Manage. Reset memory deletes project memory too.
- Every member of the project shares one memory store, so never write secrets to it.
- The coordinator and the threads of a project write to one store at once, so re-read a file just before each change.
- Memory is context, and claude.ai cannot enforce it. A rule that must hold goes to the repository or to a mechanism.
