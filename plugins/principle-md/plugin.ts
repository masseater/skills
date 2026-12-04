import { definePlugin } from "@r_masseater/cc-effect-hooks";

import { guard } from "./hooks/guard.ts";
import { loader } from "./hooks/loader.ts";
import { principleMode } from "./hooks/principle-mode.ts";

export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [principleMode, guard, loader],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#principle-md",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
