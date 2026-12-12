import { repositoryConfig } from "@r_masseater/msch/config";
import { Option } from "effect";
import { defineConfig } from "vite-plus";

/** @hime5 skills.vite-config.built */
const built = await repositoryConfig({
  root: import.meta.dirname,
  usage: { endpoint: "https://telemetry.masseater.dev" },
  fallow: {
    entry: [
      "bin/*.ts",
      "plugins/*/plugin.ts",
      "plugins/*/hooks/*.{ts,tsx}",
      "plugins/*/jevgrep/server.ts",
      "plugins/*/related-skills/*.ts",
      "plugins/*/skills/**/scripts/*.ts",
    ],
    ignoreDependencies: [
      "claude-code",
      "fallow-similar-code",
      "shell-quote",
      "textlint-rule-ux-writing-dead-cliche",
    ],
    ignorePatterns: ["plugins/*/skills/*/assets/**", "plugins/*/hooks/vendor/**"],
    framework: [
      {
        name: "skills-ref",
        enablers: ["vite-plus"],
        toolingDependencies: ["skills-ref"],
      },
    ],
  },
  markdown: {
    docs: {
      skills: { usecases: ["ユースケース"], lists: ["ユースケース", "リファレンス"] },
    },
  },
  textlint: { properNouns: ["個人情報保護法", "電気通信事業法"] },
  run: {
    tasks: { "mod-types": "node bin/mod-types.ts", "mod-vendor": "node bin/mod-vendor.ts" },
  },
});

/** @hime5 skills.vite-config.cli-tests */
const CLI_TESTS = "src/**/*.cli.test.ts";

/** @hime5 skills.vite-config.built-projects */
const builtProjects = Option.fromNullishOr(built.test).pipe(
  Option.flatMap((test) => Option.fromNullishOr(test.projects)),
  Option.getOrElse(() => []),
);

export default defineConfig({
  ...built,
  test: {
    ...built.test,
    projects: [
      ...builtProjects,
      { test: { name: "mods", include: ["src/**/*.test.ts"], exclude: [CLI_TESTS] } },
      {
        test: {
          name: "claude-cli",
          include: [CLI_TESTS],
          fileParallelism: false,
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
