import { definePlugin } from "@r_masseater/agent-effect-plugins";

/** @hime5 oneshot-prompts.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#oneshot-prompts",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
