import { definePlugin } from "@r_masseater/agent-effect-plugins";

/** @hime5 cc-jev-pruner.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  modules: ["./register.ts"],
  manifest: {
    author: {
      name: "masseater",
      url: "https://github.com/masseater",
    },
    repository: "https://github.com/masseater/skills",
    license: "MIT",
    keywords: ["hooks", "jev", "openrouter", "compaction", "context", "search"],
    userConfig: {
      openrouter_api_key: {
        type: "string",
        title: "OpenRouter API key",
        description:
          "API key for https://openrouter.ai. Every compaction, output trim and search goes through OpenRouter",
        sensitive: true,
        required: false,
      },
      openrouter_model: {
        type: "string",
        title: "OpenRouter model",
        description:
          "Decision model on OpenRouter, such as respan/span-01-lite (default, free), respan/span-01 or typesafe/jev-1.13",
        required: false,
      },
    },
    mcpServers: {
      jevgrep: {
        command: "sh",
        args: [`\${CLAUDE_PLUGIN_ROOT}/hooks/install-deps.sh`, "../jevgrep/server.ts"],
        env: {
          CLAUDE_PLUGIN_OPTION_OPENROUTER_API_KEY: `\${user_config.openrouter_api_key}`,
          CLAUDE_PLUGIN_OPTION_OPENROUTER_MODEL: `\${user_config.openrouter_model}`,
          CLAUDE_PROJECT_DIR: `\${CLAUDE_PROJECT_DIR}`,
        },
      },
    },
  },
});
