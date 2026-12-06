# cc-jev-pruner

This plugin keeps Claude's context small: an OpenRouter judge model drops tool calls that are no longer needed and cuts long Bash output, and its MCP server finds the code behind a behavior described in words.

- The hooks need the `openrouter_api_key` config of the plugin, and compaction and output cutting need `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1`.
