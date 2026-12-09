import { choose, onlyIf } from "./choose.ts";
import { chunkBoundary, linesOf, protectedLines } from "./output-chunks.ts";
import type { OutputChunk } from "./output-chunks.ts";
import { Array as Arr, Number as Num, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-render.compact-header */
export const COMPACT_HEADER =
  "[fast-jev-output trimmed; retained lines verbatim; omissions marked]\n";
/** @hime5 cc-jev-pruner.hooks-output-render.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-render.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-output-render.refined-chunk */
export interface RefinedChunk {
  readonly text: string;
  readonly keptLines: ReadonlySet<number>;
}

/** @hime5 cc-jev-pruner.hooks-output-render.rendering */
export interface Rendering {
  readonly chunks: readonly OutputChunk[];
  readonly kept: ReadonlySet<number>;
  readonly shrunk: ReadonlyMap<number, RefinedChunk>;
  readonly compact: boolean;
  readonly fullOutputPath: Option.Option<string>;
}

export const recoveryFooter = (path: Option.Option<string>): string =>
  Option.match(path, {
    onNone: () =>
      "\n\n[fast-jev-output not saved to disk; re-run the command if you need omitted lines]",
    onSome: (found) => `\n\n[fast-jev-output full output: ${found} (Read or grep it if needed)]`,
  });

const outputMarker = (run: readonly OutputChunk[], path: Option.Option<string>): string => {
  const lines = Num.sumAll(
    pipe(
      run,
      Arr.map((chunk) => chunk.lines),
    ),
  );
  const chars =
    Num.sumAll(
      pipe(
        run,
        Arr.map((chunk) => chunk.chars),
      ),
    ) + Math.max(NONE, run.length - ONE);
  const where = Option.match(path, {
    onNone: () => "; not saved to disk, re-run the command if you need these lines",
    onSome: (found) => `; full output: ${found} (Read or grep it if needed)`,
  });
  return `[fast-jev-output trimmed ${String(lines)} lines (${String(chars)} chars)${where}]`;
};

const omittedMarker = (count: number): readonly string[] =>
  onlyIf(count > NONE, `[${String(count)} lines omitted]`);

const keepsLine = (rendering: Rendering, index: number, at: number): boolean =>
  rendering.kept.has(index) &&
  Option.match(Option.fromUndefinedOr(rendering.shrunk.get(index)), {
    onNone: () => true,
    onSome: (refined) => refined.keptLines.has(at),
  });

const compactBody = (rendering: Rendering): string => {
  const parts: string[] = [];
  let omitted = NONE;
  for (const [index, chunk] of rendering.chunks.entries()) {
    for (const [at, line] of linesOf(chunk.text).entries()) {
      if (keepsLine(rendering, index, at)) {
        parts.push(...omittedMarker(omitted), line);
        omitted = NONE;
      } else {
        omitted += ONE;
      }
    }
  }
  parts.push(...omittedMarker(omitted));
  return Arr.join(parts, "\n");
};

const shownText = (rendering: Rendering, index: number, chunk: OutputChunk): string =>
  Option.match(Option.fromUndefinedOr(rendering.shrunk.get(index)), {
    onNone: () => chunk.text,
    onSome: (refined) => refined.text,
  });

const runMarker = (rendering: Rendering, run: readonly OutputChunk[]): readonly string[] =>
  onlyIf(Arr.isReadonlyArrayNonEmpty(run), outputMarker(run, rendering.fullOutputPath));

const markedBody = (rendering: Rendering): string => {
  const parts: string[] = [];
  let run: OutputChunk[] = [];
  for (const [index, chunk] of rendering.chunks.entries()) {
    if (rendering.kept.has(index)) {
      parts.push(...runMarker(rendering, run), shownText(rendering, index, chunk));
      run = [];
    } else {
      run.push(chunk);
    }
  }
  return Arr.join([...parts, ...runMarker(rendering, run)], "\n");
};

export const renderOutput = (rendering: Rendering): string => {
  if (rendering.compact) {
    return `${COMPACT_HEADER}${compactBody(rendering)}${recoveryFooter(rendering.fullOutputPath)}`;
  }
  return markedBody(rendering);
};

/** @hime5 cc-jev-pruner.hooks-output-render.retaining */
export interface Retaining {
  readonly chunks: readonly OutputChunk[];
  readonly compact: boolean;
  readonly fullOutputPath: Option.Option<string>;
  readonly fixed: ReadonlyMap<number, ReadonlySet<number>>;
}

const retainedLines = (
  retaining: Retaining,
  index: number,
  chunk: OutputChunk,
): readonly number[] => {
  const lines = linesOf(chunk.text);
  const keep = Option.getOrElse(Option.fromUndefinedOr(retaining.fixed.get(index)), () =>
    protectedLines(lines, chunkBoundary(retaining.chunks, index)),
  );
  return pipe(
    Arr.fromIterable(keep),
    Arr.map((at) =>
      Arr.get(lines, at).pipe(
        Option.getOrElse(() => ""),
        Str.length,
      ),
    ),
  );
};

export const minimumRetainedChars = (retaining: Retaining): number => {
  const lengths = pipe(
    retaining.chunks,
    Arr.flatMap((chunk, index) => retainedLines(retaining, index, chunk)),
  );
  const footer = pipe(retaining.fullOutputPath, recoveryFooter, Str.length);
  const framing = choose(retaining.compact, Str.length(COMPACT_HEADER) + footer, NONE);
  return Num.sumAll(lengths) + Math.max(NONE, lengths.length - ONE) + framing;
};
