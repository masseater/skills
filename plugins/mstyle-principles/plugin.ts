import { definePlugin } from "@r_masseater/cc-effect-hooks";

import { preToolGuard } from "./hooks/pre-tool-guard.ts";
import { principleLoader } from "./hooks/principle-loader.ts";
import { principleMode } from "./hooks/principle-mode.ts";

export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [principleMode, preToolGuard, principleLoader],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#mstyle-principles",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
