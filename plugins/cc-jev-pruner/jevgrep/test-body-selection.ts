import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { foldLeft } from "#hooks/index.ts";
import { shownExcerpts } from "#jevgrep/call-context.ts";
import type { EvaluationFailed } from "#jevgrep/evaluation-failed.ts";
import type { Evaluator } from "#jevgrep/evaluator.ts";
import { whole } from "#jevgrep/evidence-text.ts";
import { testBodyRequest } from "#jevgrep/requests.ts";
import type { TestCandidate } from "#jevgrep/requests.ts";
import { testCandidates } from "#jevgrep/test-bodies.ts";
import type { TestInput } from "#jevgrep/test-bodies.ts";
import { linesIn, sourceText } from "#jevgrep/text.ts";
import type { EvidenceRange, Excerpt, Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-test-body-selection.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-test-body-selection.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-test-body-selection.keep-above */
const KEEP_ABOVE = 0.5;

/** @hime5 cc-jev-pruner.jevgrep-test-body-selection.test-change */
export interface TestChange {
  readonly path: string;
  readonly presentationExcerpts: readonly Excerpt[];
  readonly presentationSelected: readonly EvidenceRange[];
}

/** @hime5 cc-jev-pruner.jevgrep-test-body-selection.decision */
interface Decision {
  readonly candidate: TestCandidate;
  readonly keep: boolean;
}

const covers = (ranges: readonly Range[], line: number): boolean =>
  pipe(
    ranges,
    Arr.some((range) => Num.between(line, { minimum: range.startLine, maximum: range.endLine })),
  );

const runs = (lines: readonly number[]): readonly Range[] =>
  foldLeft(lines, [] as readonly Range[], (found, line) =>
    Option.match(Arr.last(found), {
      onNone: () => [{ startLine: line, endLine: line }],
      onSome: (last) => {
        if (last.endLine + ONE !== line) {
          return [...found, { startLine: line, endLine: line }];
        }
        return [...Arr.dropRight(found, ONE), { startLine: last.startLine, endLine: line }];
      },
    }),
  );

/** @hime5 cc-jev-pruner.jevgrep-test-body-selection.cut */
interface Cut {
  readonly removed: readonly Range[];
  readonly kept: readonly Range[];
}

const subtract = (cut: Cut, range: Range): readonly Range[] =>
  runs(
    pipe(
      Arr.range(range.startLine, range.endLine),
      Arr.filter((line) => !covers(cut.removed, line) || covers(cut.kept, line)),
    ),
  );

const candidatesWhere = (local: readonly Decision[], keep: boolean): readonly TestCandidate[] =>
  pipe(
    local,
    Arr.filter((decision) => decision.keep === keep),
    Arr.map((decision) => decision.candidate),
  );

const changeFor = (input: TestInput, decisions: readonly Decision[]): readonly TestChange[] => {
  const { snapshot, file } = input;
  const local = pipe(
    decisions,
    Arr.filter((decision) => decision.candidate.path === snapshot.path),
  );
  const cut = { removed: candidatesWhere(local, false), kept: candidatesWhere(local, true) };
  if (!Arr.isReadonlyArrayNonEmpty(cut.removed)) {
    return [];
  }
  const text = sourceText(snapshot.source);
  const presentationExcerpts = pipe(
    shownExcerpts(file),
    Arr.flatMap((excerpt) => subtract(cut, excerpt.range)),
    Arr.map((range) => ({ range: whole(range), source: linesIn(text, range) })),
    Arr.filter((excerpt) => Str.isNonEmpty(Str.trim(excerpt.source))),
  );
  const presentationSelected = pipe(
    Option.getOrElse(file.presentationSelected, () => file.selected),
    Arr.flatMap((range) => subtract(cut, range)),
    Arr.map(whole),
  );
  return [{ path: snapshot.path, presentationExcerpts, presentationSelected }];
};

const decided = (
  evaluator: Evaluator,
  query: string,
  batch: readonly TestCandidate[],
): Effect.Effect<readonly Decision[], EvaluationFailed> =>
  evaluator.evaluate(testBodyRequest(query, batch), false).pipe(
    Effect.map((answers) =>
      pipe(
        batch,
        Arr.map((candidate, index) => ({
          candidate,
          keep: Option.getOrElse(Rec.get(answers, `q${String(index)}`), () => NONE) > KEEP_ABOVE,
        })),
      ),
    ),
  );

export const selectTestBodies = Effect.fn("selectTestBodies")(function* selectTestBodies(
  query: string,
  inputs: readonly TestInput[],
  evaluator: Evaluator,
) {
  const batches = yield* testCandidates(inputs);
  const answered = yield* Effect.forEach(batches, (batch) => decided(evaluator, query, batch), {
    concurrency: 1,
  });
  const decisions = Arr.flatten(answered);
  if (
    !pipe(
      decisions,
      Arr.some((decision) => decision.keep),
    )
  ) {
    return [];
  }
  return pipe(
    inputs,
    Arr.flatMap((input) => changeFor(input, decisions)),
  );
});
