import { runHook } from "@r_masseater/agent-effect-plugins";
import { noul } from "@typesafe-ai/sdk";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import {
  existing,
  sectionsOf,
  postToolTeacher,
  toolField,
  checkOf,
  failedOf,
  reportOf,
  repositoryOf,
  isScratch,
} from "./lib/index.ts";

/** @hime5 cc-jev-teacher.hooks-script-review.script-names */
const SCRIPT_NAMES: ReadonlySet<string> = new Set([
  "package.json",
  "vite.config.js",
  "vite.config.ts",
  "vite.config.mjs",
  "vite.config.mts",
  "vite.config.cjs",
  "vite.config.cts",
  "Makefile",
  "justfile",
  "mise.toml",
  "turbo.json",
  "Taskfile.yml",
  "Taskfile.yaml",
]);
/** @hime5 cc-jev-teacher.hooks-script-review.yaml-extensions */
const YAML_EXTENSIONS: ReadonlySet<string> = new Set([".yml", ".yaml"]);
/** @hime5 cc-jev-teacher.hooks-script-review.limit */
const LIMIT = 12_000;
const FIRST = 0;
const WORKFLOW_DEPTH = 3;
const WORKFLOW_DIR_OFFSET = 2;

const basenameOf = (filePath: string): string =>
  Option.getOrElse(Arr.last(Str.split("/")(filePath)), () => "");

const extensionOf = (name: string): string =>
  pipe(
    Str.lastIndexOf(".")(name),
    Option.filter((dot) => dot > FIRST),
    Option.map((dot) => Str.slice(dot)(name)),
    Option.getOrElse(() => ""),
  );

const isScriptFile = (filePath: string): boolean => {
  const normalized = Str.replaceAll("\\", "/")(filePath);
  const base = basenameOf(normalized);
  if (SCRIPT_NAMES.has(base)) {
    return true;
  }
  const segments = pipe(normalized, Str.split("/"), Arr.filter(Str.isNonEmpty));
  return (
    segments.length >= WORKFLOW_DEPTH &&
    segments.at(-WORKFLOW_DEPTH) === ".github" &&
    segments.at(-WORKFLOW_DIR_OFFSET) === "workflows" &&
    YAML_EXTENSIONS.has(extensionOf(base))
  );
};

/** @hime5 cc-jev-teacher.hooks-script-review.checks */
const checks = {
  duplicated: checkOf(
    noul(
      "Do two or more scripts or tasks in `files` run the same tool over the same targets, differing only in options, so that keeping more than one is redundant? Entries that run at a different time or on a different subset of files, such as a hook over staged files or a CI step, are not duplicates.",
    ),
    "同じ意味を持つスクリプトが複数定義されています。1つにまとめてください。",
  ),
  hardcoded: checkOf(
    noul(
      "Does a script, task, or CI step in `files` hand its target files or directories to a tool by listing each one by name, so that a new file of the same kind would be skipped until someone edits the script?",
    ),
    "対象のファイルやディレクトリを1つずつハードコードしていて、増えたときに追いつきません。増えても書き足さずに済むよう、対象がまとめて決まる形にしてください。",
  ),
};

const scriptsOf = (files: readonly string[]): readonly string[] =>
  pipe(
    files,
    Arr.filter((file) => isScriptFile(file) && !Str.includes("node_modules/")(file)),
  );

const reviewed = Effect.fn("reviewed")(function* reviewed(path: string) {
  const present = yield* existing(path);
  const scratch = yield* isScratch(path);
  if (!isScriptFile(path) || !present || scratch) {
    return Option.none<string>();
  }
  const repository = yield* repositoryOf(path);
  return yield* Option.match(repository, {
    onNone: () => Effect.succeed(Option.none<string>()),
    onSome: (found) => Effect.asSome(sectionsOf(found, scriptsOf(found.files), LIMIT)),
  });
});

/**
 * @hime5 cc-jev-teacher.hooks-script-review.script-review
 * @internal
 */
export const scriptReview = postToolTeacher(
  "script-review",
  { entry: import.meta.url, matcher: String.raw`^(Write|Edit)$` },
  ({ input, jev }) =>
    Effect.gen(function* scriptReviewRun() {
      const path = toolField(input, "file_path");
      const files = yield* reviewed(path);
      if (Option.isNone(files)) {
        return Option.none<string>();
      }
      const failed = yield* failedOf(jev, { files: files.value }, checks);
      return reportOf(failed, `${path} を直してください。`);
    }),
);

if (import.meta.main) {
  runHook(scriptReview, "cc-jev-teacher");
}
