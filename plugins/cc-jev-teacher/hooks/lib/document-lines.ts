import type { JevState } from "@r_masseater/masseater-utils/plugin-kit";
import { noul } from "@typesafe-ai/sdk";
import type { NoulQuestion } from "@typesafe-ai/sdk";
import { Array as Arr, Effect, Option, Order, Record as Rec, String as Str, pipe } from "effect";

import { noulsOf, questionsOf, yesKeysOf } from "./jev.ts";
import type { Checks, Jev, Noul } from "./jev.ts";

/** @hime5 cc-jev-teacher.hooks-lib-document-lines.review */
export interface Review {
  readonly checks: Checks;
  readonly failed: readonly string[];
}

/** @hime5 cc-jev-teacher.hooks-lib-document-lines.line */
interface Line {
  readonly number: number;
  readonly text: string;
}

/** @hime5 cc-jev-teacher.hooks-lib-document-lines.margin */
const MARGIN = 0.1;
/** @hime5 cc-jev-teacher.hooks-lib-document-lines.max-lines */
const MAX_LINES = 5;
/** @hime5 cc-jev-teacher.hooks-lib-document-lines.preview */
const PREVIEW = 80;
/** @hime5 cc-jev-teacher.hooks-lib-document-lines.first */
const FIRST = 0;
/** @hime5 cc-jev-teacher.hooks-lib-document-lines.next */
const NEXT = 1;
/** @hime5 cc-jev-teacher.hooks-lib-document-lines.ask */
const ASK = "Is this line of `document` one of the lines that make the answer to `question` yes?";

const linesIn = (document: string): readonly Line[] =>
  pipe(
    Str.split("\n")(document),
    Arr.map((text, index): Line => ({ number: index + NEXT, text })),
    Arr.filter((line) => Str.isNonEmpty(Str.trim(line.text))),
  );

const questionOf = (instructions: NoulQuestion, line: Line): NoulQuestion =>
  noul({
    question: pipe(
      Option.fromUndefinedOr(instructions.instructions),
      Option.getOrElse(() => ""),
    ),
    line: line.number,
    text: line.text,
    ask: ASK,
  });

const lineQuestions = (
  checks: Checks,
  failed: readonly string[],
  lines: readonly Line[],
): Readonly<Record<string, NoulQuestion>> =>
  pipe(
    failed,
    Arr.flatMap((key) =>
      pipe(
        Rec.get(checks, key),
        Option.filter((check) => !check.wholeFile),
        Option.map((check) => [key, check] as const),
        Option.toArray,
      ),
    ),
    Arr.flatMap(([key, check]) =>
      pipe(
        lines,
        Arr.map((line) => [`${key}:${line.number}`, questionOf(check.question, line)] as const),
      ),
    ),
    Rec.fromEntries,
  );

const numberOf = (answer: Noul): number =>
  pipe(
    Str.split(":")(answer.key),
    Arr.last,
    Option.map(Number),
    Option.getOrElse(() => FIRST),
  );

const previewOf = (lines: readonly Line[], number: number): string =>
  pipe(
    Arr.findFirst(lines, (line) => line.number === number),
    Option.map((line) => Str.slice(FIRST, PREVIEW)(Str.trim(line.text))),
    Option.map((text) => `L${number}: ${text}`),
    Option.getOrElse(() => `L${number}: `),
  );

const topLines = (
  nouls: readonly Noul[],
  key: string,
  lines: readonly Line[],
): readonly string[] => {
  const ofKey = pipe(
    nouls,
    Arr.filter((answer) => Str.startsWith(`${key}:`)(answer.key)),
  );
  const top = pipe(
    ofKey,
    Arr.map((answer) => answer.noul),
    Arr.match({ onEmpty: () => FIRST, onNonEmpty: Arr.max(Order.Number) }),
  );
  return pipe(
    ofKey,
    Arr.filter((answer) => answer.noul >= top - MARGIN),
    Arr.sortWith((answer) => -answer.noul, Order.Number),
    Arr.take(MAX_LINES),
    Arr.map(numberOf),
    Arr.sortWith((number) => number, Order.Number),
    Arr.map((number) => previewOf(lines, number)),
  );
};

/** @internal */
export const linesOf = Effect.fn("linesOf")(function* linesOf(
  jev: Jev,
  state: JevState & { readonly document: string },
  { checks, failed }: Review,
) {
  const lines = linesIn(state.document);
  const questions = lineQuestions(checks, failed, lines);
  if (Rec.isEmptyRecord(questions)) {
    return Rec.empty<string, readonly string[]>();
  }
  const nouls = yield* noulsOf(jev, state, questions);
  return pipe(
    failed,
    Arr.map((key) => [key, topLines(nouls, key, lines)] as const),
    Rec.fromEntries,
  );
});

/** @internal */
export const reviewOf = Effect.fn("reviewOf")(function* reviewOf(
  jev: Jev,
  state: JevState & { readonly document: string },
  checks: Checks,
) {
  const failed = yield* yesKeysOf(jev, state, questionsOf(checks));
  const lines = yield* linesOf(jev, state, { checks, failed });
  return { checks, failed, lines };
});
