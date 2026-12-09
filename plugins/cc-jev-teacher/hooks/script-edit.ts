import { runHook } from "@r_masseater/agent-effect-plugins";
import { noul } from "@typesafe-ai/sdk";
import { Effect } from "effect";

import { preToolTeacher, toolField, checkOf, failedOf, reportOf } from "./lib/index.ts";

/** @hime5 cc-jev-teacher.hooks-script-edit.checks */
const checks = {
  script: checkOf(
    noul(
      "The assistant uses a shell command to edit source code or documents: running `command` changes the text inside existing source or document files. Commands that only read, run, test, check, format, or commit, and commands that write only temporary, generated, or lock files, do not count. Text handed to a program as input (such as a commit message) is data, not a file write.",
    ),
    "数ファイル程度の編集にスクリプトを使っています。変更が見えて確かめられるよう、ファイルを直接編集してください。",
  ),
};

/**
 * @hime5 cc-jev-teacher.hooks-script-edit.script-edit
 * @internal
 */
export const scriptEdit = preToolTeacher(
  "script-edit",
  { entry: import.meta.url, matcher: String.raw`^Bash$` },
  ({ input, jev }) =>
    Effect.gen(function* scriptEditRun() {
      const command = toolField(input, "command");
      const failed = yield* failedOf(jev, { command }, checks);
      return reportOf(failed, "");
    }),
);

if (import.meta.main) {
  runHook(scriptEdit, "cc-jev-teacher");
}
