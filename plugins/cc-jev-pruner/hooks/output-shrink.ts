import type { OutputHistoryEntry } from "./bash-history.js";
import { keepScore } from "./bash-retention.js";
import { choose, onlyIf } from "./choose.js";
import type { Engine } from "./engine.js";
import { noulOf } from "./jev.js";
import type { Ask } from "./jev.js";
import { chunkOf, linesOf, protectedLines } from "./output-chunks.js";
import type { Boundary, OutputChunk } from "./output-chunks.js";
import type { RefinedChunk } from "./output-render.js";
import { questionsOf, scoringRequests } from "./output-requests.js";
import type { Scoring, ScoringRequest } from "./output-requests.js";
import { Array as Arr, Effect, Option, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-shrink.refine-group-lines */
const REFINE_GROUP_LINES = 5;
/** @hime5 cc-jev-pruner.hooks-output-shrink.single-line */
const SINGLE_LINE = 1;
/** @hime5 cc-jev-pruner.hooks-output-shrink.min-groups */
const MIN_GROUPS = 2;
/** @hime5 cc-jev-pruner.hooks-output-shrink.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-shrink.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-output-shrink.shrinking */
export interface Shrinking {
  readonly scoring: Scoring;
  readonly histories: readonly (readonly OutputHistoryEntry[])[];
  readonly ask: Ask;
  readonly keepThreshold: number;
  readonly maxStateTokens: number;
  readonly compact: boolean;
}

/** @hime5 cc-jev-pruner.hooks-output-shrink.shrink-target */
export interface ShrinkTarget {
  readonly chunk: OutputChunk;
  readonly maxRequests: number;
  readonly targetChars: number;
  readonly boundary: Boundary;
}

const fullyCovered = (
  requests: readonly ScoringRequest[],
  groups: readonly OutputChunk[],
  histories: number,
): boolean => {
  const covered = pipe(
    requests,
    Arr.flatMap((request) => request.batch),
  );
  return pipe(
    groups,
    Arr.every(
      (group) =>
        pipe(
          covered,
          Arr.filter((chunk) => chunk === group),
        ).length === histories,
    ),
  );
};

const scoresOf = Effect.fn("scoresOf")(function* scoresOf(
  shrinking: Shrinking,
  requests: readonly ScoringRequest[],
) {
  const scores = new Map<string, number>();
  for (const request of requests) {
    const answers = yield* shrinking.ask(request.state, questionsOf(request.batch));
    for (const group of request.batch) {
      const score = yield* noulOf(answers, group.id);
      scores.set(group.id, Math.max(scores.get(group.id) ?? NONE, score));
    }
  }
  return scores;
});

const marker = (compact: boolean, count: number): string =>
  choose(
    compact,
    `[${String(count)} lines omitted]`,
    `[fast-jev-output trimmed ${String(count)} more lines from this section]`,
  );

const refinedText = (
  lines: readonly string[],
  keep: ReadonlySet<number>,
  compact: boolean,
): string => {
  const parts: string[] = [];
  let removed = NONE;
  for (const [index, line] of lines.entries()) {
    if (keep.has(index)) {
      parts.push(...onlyIf(removed > NONE, marker(compact, removed)), line);
      removed = NONE;
    } else {
      removed += ONE;
    }
  }
  parts.push(...onlyIf(removed > NONE, marker(compact, removed)));
  return Arr.join(parts, "\n");
};

/** @hime5 cc-jev-pruner.hooks-output-shrink.kept */
interface Kept {
  readonly lines: readonly string[];
  readonly groups: readonly OutputChunk[];
  readonly groupLines: number;
  readonly scores: ReadonlyMap<string, number>;
}

const keptLines = (shrinking: Shrinking, target: ShrinkTarget, kept: Kept): ReadonlySet<number> => {
  const scored = pipe(
    kept.groups,
    Arr.flatMap((group, index) => {
      if (!keepScore(kept.scores.get(group.id) ?? NONE, shrinking.keepThreshold)) {
        return [];
      }
      const last = Math.min((index + ONE) * kept.groupLines, kept.lines.length) - ONE;
      return Arr.range(index * kept.groupLines, last);
    }),
  );
  return new Set([...protectedLines(kept.lines, target.boundary), ...scored]);
};

const refinedOf = (
  shrinking: Shrinking,
  target: ShrinkTarget,
  kept: Kept,
): Option.Option<RefinedChunk> => {
  const keep = keptLines(shrinking, target, kept);
  if (keep.size === kept.lines.length) {
    return Option.none();
  }
  if (keep.size === NONE) {
    return Option.some({ text: "", keptLines: keep });
  }
  return Option.some({ text: refinedText(kept.lines, keep, shrinking.compact), keptLines: keep });
};

const groupsOf = (lines: readonly string[], groupLines: number): readonly OutputChunk[] =>
  pipe(
    lines,
    Arr.chunksOf(groupLines),
    Arr.map((group, index) => chunkOf("g", index, group)),
  );

const shrinkScored = Effect.fn("shrinkScored")(function* shrinkScored(
  shrinking: Shrinking,
  target: ShrinkTarget,
) {
  const lines = linesOf(target.chunk.text);
  const groupLines = choose(
    target.chunk.chars > target.targetChars,
    SINGLE_LINE,
    REFINE_GROUP_LINES,
  );
  if (lines.length <= groupLines * MIN_GROUPS) {
    return Option.none<RefinedChunk>();
  }
  const groups = groupsOf(lines, groupLines);
  const requests = yield* scoringRequests(
    { scoring: shrinking.scoring, chunks: groups, maxStateTokens: shrinking.maxStateTokens },
    shrinking.histories,
  );
  if (
    requests.length > target.maxRequests ||
    !fullyCovered(requests, groups, shrinking.histories.length)
  ) {
    return Option.none<RefinedChunk>();
  }
  const scores = yield* scoresOf(shrinking, requests);
  return refinedOf(shrinking, target, { lines, groups, groupLines, scores });
});

export const shrinkChunk = (
  shrinking: Shrinking,
  target: ShrinkTarget,
): Effect.Effect<Option.Option<RefinedChunk>, never, Engine> =>
  shrinkScored(shrinking, target).pipe(
    Effect.catchCause(() => Effect.succeed(Option.none<RefinedChunk>())),
  );
