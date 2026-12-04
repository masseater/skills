import { definePlugin } from "@r_masseater/cc-effect-hooks";

import { guard } from "./hooks/guard.ts";
import { loader } from "./hooks/loader.ts";

export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [guard, loader],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/skills#principle-md",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
  },
});
