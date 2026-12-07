import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { sessionStart } from "./hooks/session-start.ts";

export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [sessionStart],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#cross-similar-code",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
