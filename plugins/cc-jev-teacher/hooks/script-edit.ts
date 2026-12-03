import { noul } from "@typesafe-ai/sdk";
import { Effect } from "effect";

import { ToolInput, teacherHook, toolFields } from "./lib/hook.ts";
import { checkOf, failedOf } from "./lib/jev.ts";
import { reportOf } from "./lib/report.ts";
import { stringOf } from "./lib/transcript-entry.ts";

const checks = {
  script: checkOf(
    noul(
      "The assistant uses a shell command to edit source code or documents: running `command` changes the text inside existing source or document files. Commands that only read, run, test, check, format, or commit, and commands that write only temporary, generated, or lock files, do not count. Text handed to a program as input (such as a commit message) is data, not a file write.",
    ),
    "数ファイル程度の編集にスクリプトを使っています。変更が見えて確かめられるよう、ファイルを直接編集してください。",
  ),
};

teacherHook("script-edit", ToolInput, ({ input, jev }) =>
  Effect.gen(function* scriptEdit() {
    const command = stringOf(toolFields(input), "command");
    const failed = yield* failedOf(jev, { command }, checks);
    return reportOf(failed, "");
  }),
);
