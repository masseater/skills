import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { recordToolInput } from "./hooks/record-tool-input.ts";
import { sessionStart } from "./hooks/session-start.ts";
import { translateDisplay } from "./hooks/translate-display.ts";
import { translateToolInputHook } from "./hooks/translate-tool-input.ts";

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
