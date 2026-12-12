import { repositoryConfig } from "@r_masseater/msch/config";
import { Array as Arr, Option, Predicate, Record as Rec } from "effect";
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

type Tasks = NonNullable<NonNullable<typeof built.run>["tasks"]>;

/** @hime5 skills.vite-config.built-tasks */
const builtTasks = Option.fromNullishOr(built.run).pipe(
  Option.flatMap((run) => Option.fromNullishOr(run.tasks)),
  Option.getOrElse((): Tasks => ({})),
);

type BuiltTask = Tasks[string];
type Task = Exclude<BuiltTask, string | readonly string[]>;

const isTask = (task: BuiltTask): task is Task => !Predicate.isString(task) && !Arr.isArray(task);

/** @hime5 skills.vite-config.tests-after-checks */
const testsAfterChecks = Rec.get(builtTasks, "test").pipe(
  Option.filter(isTask),
  Option.map((task) => ({
    ...task,
    dependsOn: [...Option.getOrElse(Option.fromNullishOr(task.dependsOn), () => []), "msch"],
  })),
  Option.map((test) => ({ test })),
  Option.getOrElse(() => ({})),
);

export default defineConfig({
  ...built,
  run: { ...built.run, tasks: { ...builtTasks, ...testsAfterChecks } },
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
