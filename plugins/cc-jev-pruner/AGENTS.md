# cc-jev-pruner

This plugin keeps Claude's context small: an OpenRouter judge model drops obsolete tool calls and trims long Bash output, and its MCP server locates the code behind a behavior described in natural language.

- The hooks require the plugin's `openrouter_api_key` setting, and compaction and output trimming require `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1`.
