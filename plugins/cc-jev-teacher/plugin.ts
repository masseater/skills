import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { codeReview } from "./hooks/code-review.ts";
import { configRelax } from "./hooks/config-relax.ts";
import { documentReview } from "./hooks/document-review.ts";
import { scriptEdit } from "./hooks/script-edit.ts";
import { scriptReview } from "./hooks/script-review.ts";
import { searchBeforeBuild } from "./hooks/search-before-build.ts";
import { stopReportCheck } from "./hooks/stop-report-check.ts";
import { stopSessionCheck } from "./hooks/stop-session-check.ts";

export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [
    scriptEdit,
    searchBeforeBuild,
    configRelax,
    documentReview,
    scriptReview,
    codeReview,
    stopReportCheck,
    stopSessionCheck,
  ],
  manifest: {
    author: {
      name: "masseater",
      url: "https://github.com/masseater",
    },
    repository: "https://github.com/masseater/skills",
    license: "MIT",
    keywords: ["hooks", "stop-hook", "guardrails", "jev", "openrouter"],
    userConfig: {
      openrouter_api_key: {
        type: "string",
        title: "OpenRouter API key",
        description: "API key for https://openrouter.ai. Every judgment goes through OpenRouter",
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
  },
});
