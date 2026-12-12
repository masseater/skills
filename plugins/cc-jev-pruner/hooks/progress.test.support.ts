import { choose } from "./choose.js";
import type { Ask } from "./jev.js";
import {
  answersFor,
  chunkTextsOf,
  contains,
  lineAt,
  linesOf,
  ONE,
  repeated,
} from "./output.test.support.js";
import { Array as Arr, Effect, Record as Rec, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-progress-test-support.lines */
export const LINES = 1800;
/** @hime5 cc-jev-pruner.hooks-progress-test-support.last */
export const LAST = 1799;
/** @hime5 cc-jev-pruner.hooks-progress-test-support.words */
const WORDS = 5;
/** @hime5 cc-jev-pruner.hooks-progress-test-support.keep */
export const KEEP = 0.99;
/** @hime5 cc-jev-pruner.hooks-progress-test-support.drop */
export const DROP = 0.01;
/** @hime5 cc-jev-pruner.hooks-progress-test-support.near */
const NEAR = 0.12;
/** @hime5 cc-jev-pruner.hooks-progress-test-support.important */
export const IMPORTANT = /ERROR|Exit status/u;

export const progressWith = (replacements: ReadonlyMap<number, string>): readonly string[] =>
  linesOf(
    LINES,
    (index) =>
      replacements.get(index) ??
      `progress: cache entry ${String(index)} already current; ${repeated("unchanged ", WORDS)}`,
  );

export const around = (index: number): readonly number[] => [index - ONE, index, index + ONE];

export const allKept = (
  output: string,
  lines: readonly string[],
  indexes: readonly number[],
): boolean =>
  pipe(
    indexes,
    Arr.every((index) => contains(output, lineAt(lines, index))),
  );

export const importantAsk =
  (near: readonly string[]): Ask =>
  (state, questions) => {
    const texts = chunkTextsOf(state);
    const score = (id: string): number =>
      choose(IMPORTANT.test(texts.get(id) ?? ""), KEEP, choose(Arr.contains(near, id), NEAR, DROP));
    return Effect.succeed(
      pipe(
        answersFor(questions, score),
        Rec.filter((_answer, id) => texts.has(id)),
      ),
    );
  };
