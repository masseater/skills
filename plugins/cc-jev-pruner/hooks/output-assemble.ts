import { isProtectedLine, keepScore } from "./bash-retention.js";
import { choose, onlyIf } from "./choose.js";
import type { Engine } from "./engine.js";
import { chunkBoundary, linesOf } from "./output-chunks.js";
import type { OutputChunk } from "./output-chunks.js";
import { minimumRetainedChars, renderOutput } from "./output-render.js";
import type { RefinedChunk } from "./output-render.js";
import { shrinkChunk } from "./output-shrink.js";
import type { Shrinking } from "./output-shrink.js";
import { untrimmed } from "./output-types.js";
import type { TrimDecision, TrimInput, TrimResult } from "./output-types.js";
import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Order,
  Ref,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-assemble.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-assemble.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-output-assemble.assembling */
export interface Assembling {
  readonly input: TrimInput;
  readonly chunks: readonly OutputChunk[];
  readonly scores: readonly number[];
  readonly omitted: ReadonlySet<number>;
  readonly maxChars: number;
  readonly shrinking: Shrinking;
  readonly budget: Ref.Ref<number>;
}

/** @hime5 cc-jev-pruner.hooks-output-assemble.work */
interface Work {
  readonly kept: ReadonlySet<number>;
  readonly shrunk: ReadonlyMap<number, RefinedChunk>;
  readonly fixed: ReadonlyMap<number, ReadonlySet<number>>;
}

const edgeProtected = (chunks: readonly OutputChunk[], index: number): boolean => {
  const boundary = chunkBoundary(chunks, index);
  return boundary.first || boundary.last;
};

const keptAtStart = (assembling: Assembling): ReadonlySet<number> => {
  const { chunks, scores, omitted, shrinking } = assembling;
  const kept = pipe(
    chunks,
    Arr.flatMap((chunk, index) => {
      const keep =
        omitted.has(index) ||
        isProtectedLine(chunk.text) ||
        edgeProtected(chunks, index) ||
        keepScore(
          Option.getOrElse(Arr.get(scores, index), () => NONE),
          shrinking.keepThreshold,
        );
      return onlyIf(keep, index);
    }),
  );
  return new Set(kept);
};

const rendered = (
  assembling: Assembling,
  kept: ReadonlySet<number>,
  shrunk: ReadonlyMap<number, RefinedChunk>,
): string =>
  renderOutput({
    chunks: assembling.chunks,
    kept,
    shrunk,
    compact: assembling.shrinking.compact,
    fullOutputPath: assembling.input.fullOutputPath,
  });

const unfit = (assembling: Assembling, decision: TrimDecision): TrimResult =>
  untrimmed(decision, {
    output: assembling.input.output,
    chunks: assembling.chunks.length,
    scores: assembling.scores,
  });

const charsOf = (chunks: readonly OutputChunk[], index: number): number =>
  Option.match(Arr.get(chunks, index), { onNone: () => NONE, onSome: (chunk) => chunk.chars });

const candidatesOf = (assembling: Assembling, kept: ReadonlySet<number>): readonly number[] =>
  pipe(
    Arr.fromIterable(kept),
    Arr.filter((index) => !assembling.omitted.has(index)),
    Arr.sortWith((index: number) => charsOf(assembling.chunks, index), Order.flip(Num.Order)),
  );

const allLines = (chunk: OutputChunk): ReadonlySet<number> =>
  new Set(Arr.range(NONE, linesOf(chunk.text).length - ONE));

/** @hime5 cc-jev-pruner.hooks-output-assemble.refining */
interface Refining {
  readonly chunk: OutputChunk;
  readonly index: number;
  readonly compact: boolean;
}

const withRefined = (work: Work, refining: Refining, found: RefinedChunk): Work => {
  const { chunk, index, compact } = refining;
  if (found.keptLines.size === NONE) {
    return {
      ...work,
      kept: new Set(Arr.filter(Arr.fromIterable(work.kept), (kept) => kept !== index)),
    };
  }
  if (compact || Str.length(found.text) < chunk.chars) {
    return { ...work, shrunk: new Map([...work.shrunk, [index, found]]) };
  }
  return work;
};

const fixedLines = (work: Work, refining: Refining): ReadonlySet<number> =>
  Option.match(Option.fromUndefinedOr(work.shrunk.get(refining.index)), {
    onNone: () =>
      choose(work.kept.has(refining.index), allLines(refining.chunk), new Set<number>()),
    onSome: (found) => found.keptLines,
  });

const applyRefined = (
  work: Work,
  refining: Refining,
  refined: Option.Option<RefinedChunk>,
): Work => {
  const next = Option.match(refined, {
    onNone: () => work,
    onSome: (found) => withRefined(work, refining, found),
  });
  return { ...next, fixed: new Map([...next.fixed, [refining.index, fixedLines(next, refining)]]) };
};

const retainedChars = (assembling: Assembling, work: Work): number =>
  minimumRetainedChars({
    chunks: assembling.chunks,
    compact: assembling.shrinking.compact,
    fullOutputPath: assembling.input.fullOutputPath,
    fixed: work.fixed,
  });

const shrinkOne = Effect.fn("shrinkOne")(function* shrinkOne(
  assembling: Assembling,
  work: Work,
  index: number,
) {
  const chunk = Option.getOrThrow(Arr.get(assembling.chunks, index));
  const remaining = yield* Ref.get(assembling.budget);
  const refined = yield* shrinkChunk(assembling.shrinking, {
    chunk,
    maxRequests: remaining,
    targetChars: assembling.maxChars / work.kept.size,
    boundary: chunkBoundary(assembling.chunks, index),
  });
  return applyRefined(work, { chunk, index, compact: assembling.shrinking.compact }, refined);
});

/** @hime5 cc-jev-pruner.hooks-output-assemble.shrunk */
interface Shrunk {
  readonly fits: boolean;
  readonly work: Work;
}

const shrinkToBudget = Effect.fn("shrinkToBudget")(function* shrinkToBudget(
  assembling: Assembling,
  start: Work,
) {
  let work = start;
  for (const index of candidatesOf(assembling, start.kept)) {
    const remaining = yield* Ref.get(assembling.budget);
    const text = rendered(assembling, work.kept, work.shrunk);
    if (Str.length(text) <= assembling.maxChars || remaining === NONE) {
      break;
    }
    work = yield* shrinkOne(assembling, work, index);
    if (retainedChars(assembling, work) > assembling.maxChars) {
      return { fits: false, work } satisfies Shrunk;
    }
  }
  return { fits: true, work } satisfies Shrunk;
});

const finished = (assembling: Assembling, work: Work): TrimResult => {
  const dropped = assembling.chunks.length - work.kept.size;
  if (dropped === NONE && work.shrunk.size === NONE) {
    return unfit(
      assembling,
      choose(assembling.omitted.size > NONE, "incomplete_coverage", "kept_all"),
    );
  }
  const output = rendered(assembling, work.kept, work.shrunk);
  return {
    output,
    trimmed: true,
    decision: "pruned",
    chunks: assembling.chunks.length,
    kept: work.kept.size,
    dropped,
    charsBefore: Str.length(assembling.input.output),
    charsAfter: Str.length(output),
    scores: assembling.scores,
  };
};

const shrunkWithin = (
  assembling: Assembling,
  start: Work,
): Effect.Effect<Shrunk, never, Engine> => {
  if (assembling.maxChars > NONE) {
    return shrinkToBudget(assembling, start);
  }
  return Effect.succeed({ fits: true, work: start });
};

const overBudget = (assembling: Assembling, text: string): boolean =>
  assembling.maxChars > NONE && Str.length(text) > assembling.maxChars;

export const assemble = Effect.fn("assemble")(function* assemble(assembling: Assembling) {
  const start: Work = { kept: keptAtStart(assembling), shrunk: new Map(), fixed: new Map() };
  if (overBudget(assembling, rendered(assembling, assembling.omitted, start.shrunk))) {
    return unfit(assembling, "budget_unfit");
  }
  const { fits, work } = yield* shrunkWithin(assembling, start);
  if (!fits) {
    return unfit(assembling, "budget_unfit");
  }
  if (overBudget(assembling, rendered(assembling, work.kept, work.shrunk))) {
    return unfit(assembling, "budget_unfit");
  }
  return finished(assembling, work);
});
