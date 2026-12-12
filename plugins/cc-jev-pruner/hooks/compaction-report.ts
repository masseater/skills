import { reductionRatio } from "./compaction-apply.js";
import type { CompactResult } from "./compaction.js";
import { foldLeft } from "./fold.js";
import { Array as Arr, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-compaction-report.chunk-margin */
const CHUNK_MARGIN = 24;
/** @hime5 cc-jev-pruner.hooks-compaction-report.percent */
const PERCENT = 100;
/** @hime5 cc-jev-pruner.hooks-compaction-report.decimals */
const DECIMALS = 2;
/** @hime5 cc-jev-pruner.hooks-compaction-report.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-compaction-report.one */
const ONE = 1;

export const percent = (ratio: number): string => `${String(Math.round(ratio * PERCENT))}%`;

const counted = (count: number, label: string): Option.Option<string> =>
  Option.liftPredicate(`${String(count)} ${label}`, () => count > NONE);

export const summarize = (result: CompactResult): string => {
  const { stats } = result;
  const parts = Arr.getSomes([
    counted(stats.kept, "kept"),
    counted(stats.resultsDropped, "results truncated"),
    counted(stats.callsDropped, "call_dropped"),
    counted(stats.pinned, "pinned"),
  ]);
  const calls = pipe(
    Option.liftPredicate(Arr.join(parts, ", "), Str.isNonEmpty),
    Option.getOrElse(() => "no tool calls"),
  );
  return `${percent(reductionRatio(stats))} reduction; ${calls}; state ~${String(stats.stateTokens)} tokens (${stats.stateStage}) in ${String(stats.requests)} request(s)`;
};

export const decisionLog = (result: CompactResult): readonly string[] =>
  pipe(
    result.decisions,
    Arr.filter((decision) => decision.reason !== "pinned"),
    Arr.map(
      (decision) =>
        `${decision.id}:${decision.tool}:${decision.action}/call=${decision.keepCall.toFixed(DECIMALS)}/result=${decision.keepResult.toFixed(DECIMALS)}`,
    ),
  );

const appendEntry =
  (maxChars: number) =>
  (chunks: readonly string[], entry: string): readonly string[] =>
    Option.match(Arr.last(chunks), {
      onNone: () => [entry],
      onSome: (current) => {
        const next = `${current} ${entry}`;
        if (Str.length(next) > maxChars - CHUNK_MARGIN) {
          return [...chunks, entry];
        }
        return [...Arr.dropRight(chunks, ONE), next];
      },
    });

const chunked = (entries: readonly string[], maxChars: number): readonly string[] =>
  foldLeft(entries, Arr.empty<string>(), appendEntry(maxChars));

export const decisionLogLines = (result: CompactResult, maxChars: number): readonly string[] => {
  const chunks = chunked(decisionLog(result), maxChars);
  if (Arr.isReadonlyArrayEmpty(chunks)) {
    return ["decisions: (none)"];
  }
  if (chunks.length === ONE) {
    return pipe(
      chunks,
      Arr.map((chunk) => `decisions: ${chunk}`),
    );
  }
  return pipe(
    chunks,
    Arr.map(
      (chunk, index) => `decisions (${String(index + ONE)}/${String(chunks.length)}): ${chunk}`,
    ),
  );
};
