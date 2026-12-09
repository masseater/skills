import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { preToolGuard, principleLoader } from "./hooks/index.ts";

/** @hime5 mstyle-principles.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [preToolGuard, principleLoader],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#mstyle-principles",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
