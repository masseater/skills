import { definePlugin } from "@r_masseater/agent-effect-plugins";

import {
  recordToolInput,
  sessionStart,
  translateDisplay,
  translateToolInputHook,
} from "./hooks/index.ts";

/** @hime5 plamo-ja.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [sessionStart, translateDisplay, translateToolInputHook, recordToolInput],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#plamo-ja",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
