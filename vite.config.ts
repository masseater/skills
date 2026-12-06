import { repositoryConfig } from "@r_masseater/msch/config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  ...(await repositoryConfig({
    root: import.meta.dirname,
    usage: { endpoint: "https://telemetry.masseater.dev" },
    fallow: {
      entry: [
        "plugins/*/plugin.ts",
        "plugins/*/hooks/*.{ts,tsx}",
        "plugins/*/jevgrep/server.ts",
        "plugins/*/related-skills/*.ts",
        "plugins/*/skills/**/scripts/*.ts",
      ],
      ignoreDependencies: ["claude-code", "textlint-rule-ux-writing-dead-cliche"],
      ignorePatterns: [
        ".claude/**",
        "**/fixtures/**",
        "**/upstream/**",
        "plugins/*/skills/*/assets/**",
        "plugins/*/hooks/vendor/**",
      ],
      duplicates: {
        ignore: ["**/routeTree.gen.ts"],
      },
      framework: [
        {
          name: "vite-plus",
          enablers: ["vite-plus"],
          entryPoints: ["vite.config.ts"],
          toolingDependencies: ["oxlint-tsgolint", "skills-ref"],
        },
      ],
    },
    markdown: { docs: { skills: { usecases: ["ユースケース"] } } },
    textlint: { properNouns: ["個人情報保護法", "電気通信事業法"] },
  })),
});
