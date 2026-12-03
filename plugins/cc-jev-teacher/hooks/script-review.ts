import { runHook } from "@r_masseater/cc-effect-hooks";
import { noul } from "@typesafe-ai/sdk";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { existing, sectionsOf } from "./lib/files.ts";
import { postToolTeacher, toolFields } from "./lib/hook.ts";
import { checkOf, failedOf } from "./lib/jev.ts";
import { reportOf } from "./lib/report.ts";
import { repositoryOf } from "./lib/repository.ts";
import { isScratch } from "./lib/scratch.ts";
import { stringOf } from "./lib/transcript-entry.ts";

const SCRIPT_FILE =
  /(?:^|\/)(?:package\.json|vite\.config\.[cm]?[jt]s|Makefile|justfile|mise\.toml|turbo\.json|Taskfile\.ya?ml|\.github\/workflows\/[^/]+\.ya?ml)$/u;
const LIMIT = 12_000;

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
    Arr.filter((file) => SCRIPT_FILE.test(file) && !Str.includes("node_modules/")(file)),
  );

const reviewed = Effect.fn("reviewed")(function* reviewed(path: string) {
  const present = yield* existing(path);
  const scratch = yield* isScratch(path);
  if (!SCRIPT_FILE.test(path) || !present || scratch) {
    return Option.none<string>();
  }
  const repository = yield* repositoryOf(path);
  return yield* Option.match(repository, {
    onNone: () => Effect.succeed(Option.none<string>()),
    onSome: (found) => Effect.asSome(sectionsOf(found, scriptsOf(found.files), LIMIT)),
  });
});

export const scriptReview = postToolTeacher(
  "script-review",
  { entry: import.meta.url, matcher: String.raw`^(Write|Edit)$` },
  ({ input, jev }) =>
    Effect.gen(function* scriptReview() {
      const path = stringOf(toolFields(input), "file_path");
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
