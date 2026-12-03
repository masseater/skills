import { runHook } from "@r_masseater/cc-effect-hooks";
import { noul } from "@typesafe-ai/sdk";
import { Effect, Option } from "effect";

import { existing } from "./lib/files.ts";
import { preToolTeacher, toolFields } from "./lib/hook.ts";
import { checkOf, failedOf } from "./lib/jev.ts";
import { reportOf } from "./lib/report.ts";
import { isScratch } from "./lib/scratch.ts";
import { stringOf } from "./lib/transcript-entry.ts";
import { entriesOf, instructionOf, toolCallsOf, toolUsesOf } from "./lib/transcript.ts";

const checks = {
  build: checkOf(
    noul(
      "Does the instruction ask the assistant to build something new, such as a feature, tool, script, hook, library, or mechanism (rather than only fixing a bug, changing settings, explaining, proposing, or investigating), while `tool_calls` show no search for an existing solution that already does it?",
    ),
    "作る手間と保守を減らすため、新しく作る前に既存のソリューションが無いかを調べ、使えるものが無いと確かめてから作ってください。dont-it-yourself スキルに従ってください。",
  ),
};

export const searchBeforeBuild = preToolTeacher(
  "search-before-build",
  { entry: import.meta.url, matcher: String.raw`^Write$` },
  ({ input, jev }) =>
    Effect.gen(function* searchBeforeBuild() {
      const path = stringOf(toolFields(input), "file_path");
      const present = yield* existing(path);
      const scratch = yield* isScratch(path);
      if (present || scratch) {
        return Option.none<string>();
      }
      const entries = yield* entriesOf(input.transcript_path);
      const state = {
        instruction: instructionOf(entries),
        tool_calls: toolCallsOf(toolUsesOf(entries)),
      };
      const failed = yield* failedOf(jev, state, checks);
      return reportOf(failed, "");
    }),
);

if (import.meta.main) {
  runHook(searchBeforeBuild, "cc-jev-teacher");
}
