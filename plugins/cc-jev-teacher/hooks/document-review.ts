import { runHook } from "@r_masseater/cc-effect-hooks";
import { Array as Arr, Effect, Option, Path, Record as Rec, pipe } from "effect";

import { SKILL, checksFor } from "./lib/document-checks.ts";
import { reviewOf } from "./lib/document-lines.ts";
import { PROSE_FILE, documentStateOf } from "./lib/document-state.ts";
import { existing } from "./lib/files.ts";
import { postToolTeacher, toolFields } from "./lib/hook.ts";
import type { Checks } from "./lib/jev.ts";
import { reportOf } from "./lib/report.ts";
import { isScratch } from "./lib/scratch.ts";
import { stringOf } from "./lib/transcript-entry.ts";

const reviewed = Effect.fn("reviewed")(function* reviewed(file: string) {
  const present = yield* existing(file);
  const scratch = yield* isScratch(file);
  return PROSE_FILE.test(file) && present && !scratch;
});

const detailsOf = (
  lines: Readonly<Record<string, readonly string[]>>,
  key: string,
): readonly string[] =>
  pipe(
    Rec.get(lines, key),
    Option.getOrElse((): readonly string[] => []),
    Arr.map((line) => `  - ${line}`),
  );

const itemOf = (
  checks: Checks,
  lines: Readonly<Record<string, readonly string[]>>,
  key: string,
): string =>
  pipe(
    Option.toArray(Rec.get(checks, key)),
    Arr.map((check) => `- ${check.reason}`),
    Arr.appendAll(detailsOf(lines, key)),
    Arr.join("\n"),
  );

export const documentReview = postToolTeacher(
  "document-review",
  { entry: import.meta.url, matcher: String.raw`^(Write|Edit)$` },
  ({ input, jev }) =>
    Effect.gen(function* documentReview() {
      const path = yield* Path.Path;
      const file = stringOf(toolFields(input), "file_path");
      const wanted = yield* reviewed(file);
      if (!wanted) {
        return Option.none<string>();
      }
      const name = path.basename(file);
      const state = yield* documentStateOf(file, name === SKILL);
      const { checks, failed, lines } = yield* reviewOf(jev, state, checksFor(name));
      return reportOf(
        pipe(
          failed,
          Arr.map((key) => itemOf(checks, lines, key)),
        ),
        `${file} を直してください。`,
      );
    }),
);

if (import.meta.main) {
  runHook(documentReview, "cc-jev-teacher");
}
