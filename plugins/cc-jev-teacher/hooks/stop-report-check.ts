import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { StopInput, teacherHook } from "./lib/hook.ts";
import { systemOne } from "./lib/jev.ts";
import { hitOf, pendingOf, reportChecks, reportQuestions } from "./lib/report-checks.ts";
import { reportOf } from "./lib/report.ts";
import {
  entriesOf,
  instructionOf,
  stopFeedbackOf,
  toolCallsOf,
  toolUsesOf,
} from "./lib/transcript.ts";

const reportIn = (input: typeof StopInput.Type): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(input.last_assistant_message),
    Option.map(Str.trim),
    Option.filter(Str.isNonEmpty),
  );

teacherHook("stop-report-check", StopInput, ({ input, jev }) =>
  Effect.gen(function* stopReportCheck() {
    const report = reportIn(input);
    if (Option.isNone(report)) {
      return Option.none<string>();
    }
    const entries = yield* entriesOf(input.transcript_path);
    const state = {
      instruction: instructionOf(entries),
      report: report.value,
      tool_calls: toolCallsOf(toolUsesOf(entries)),
    };
    const { answers } = yield* systemOne(jev, state, reportQuestions);
    const hit = hitOf(answers);
    const given = stopFeedbackOf(entries);
    return reportOf(
      pipe(
        reportChecks,
        Arr.filter((check) => pendingOf(check, given) && check.failed(hit)),
        Arr.map((check) => `- ${check.reason}`),
      ),
      "",
    );
  }),
);
