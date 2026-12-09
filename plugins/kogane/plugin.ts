import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { promptHook } from "./hooks/index.ts";

/** @hime5 kogane.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [promptHook],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#kogane",
    repository: "https://github.com/masseater/skills",
    license: "MIT",
  },
});
