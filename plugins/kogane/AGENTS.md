# kogane

This plugin suggests existing workspaces and installed dependencies of the current pnpm monorepo for each prompt.

- The prompt hook must never hold up a prompt. It answers within a few seconds or says nothing.
- `hooks/prompt.ts` is the UserPromptSubmit hook. On the first prompt it starts `hooks/serve.ts` in the background, which keeps EmbeddingGemma 2 loaded and answers the hook until 30 minutes pass without prompts. The server keeps the vectors of workspace descriptions in `vector-cache.sqlite` of the plugin data directory, keyed by the model and the document text, so a restarted server embeds only descriptions it has not seen.
- The hooks require Node.js and npm, which install the dependencies into the plugin data directory on the first prompt.
