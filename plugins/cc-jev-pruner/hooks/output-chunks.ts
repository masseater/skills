import { isProtectedLine } from "./bash-retention.js";
import { choose, onlyIf } from "./choose.js";
import { Array as Arr, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-output-chunks.max-chunks */
export const MAX_CHUNKS = 200;
/** @hime5 cc-jev-pruner.hooks-output-chunks.max-line-chars */
const MAX_LINE_CHARS = 2000;
/** @hime5 cc-jev-pruner.hooks-output-chunks.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-output-chunks.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-output-chunks.output-chunk */
export interface OutputChunk {
  readonly id: string;
  readonly text: string;
  readonly lines: number;
  readonly chars: number;
}

/** @hime5 cc-jev-pruner.hooks-output-chunks.boundary */
export interface Boundary {
  readonly first: boolean;
  readonly last: boolean;
}

export const linesOf = (text: string): readonly string[] => Str.split("\n")(text);

const piecesOf = (line: string): readonly string[] => {
  if (Str.length(line) <= MAX_LINE_CHARS) {
    return [line];
  }
  const pieces = Math.ceil(Str.length(line) / MAX_LINE_CHARS);
  return pipe(
    Arr.range(NONE, pieces - ONE),
    Arr.map((piece) => Str.slice(piece * MAX_LINE_CHARS, (piece + ONE) * MAX_LINE_CHARS)(line)),
  );
};

export const splitLongLines = (output: string): readonly string[] =>
  pipe(
    linesOf(output),
    Arr.flatMap((line) => piecesOf(line)),
  );

/** @hime5 cc-jev-pruner.hooks-output-chunks.grouping */
interface Grouping {
  readonly lineLimit: number;
  readonly charLimit: number;
}

/** @hime5 cc-jev-pruner.hooks-output-chunks.group */
interface Group {
  readonly lines: readonly string[];
  readonly chars: number;
}

const EMPTY_GROUP: Group = { lines: [], chars: NONE };

const startsNewGroup = (grouping: Grouping, current: Group, line: string): boolean => {
  if (Arr.isReadonlyArrayEmpty(current.lines)) {
    return false;
  }
  if (grouping.charLimit > NONE) {
    return current.chars + ONE + Str.length(line) > grouping.charLimit;
  }
  return current.lines.length >= grouping.lineLimit;
};

const grown = (current: Group, line: string): Group => ({
  lines: [...current.lines, line],
  chars: current.chars + Str.length(line) + Number(Arr.isReadonlyArrayNonEmpty(current.lines)),
});

const groupLines = (
  lines: readonly string[],
  grouping: Grouping,
): readonly (readonly string[])[] => {
  const groups: (readonly string[])[] = [];
  let current = EMPTY_GROUP;
  for (const line of lines) {
    if (startsNewGroup(grouping, current, line)) {
      groups.push(current.lines);
      current = EMPTY_GROUP;
    }
    current = grown(current, line);
  }
  return [...groups, ...onlyIf(Arr.isReadonlyArrayNonEmpty(current.lines), current.lines)];
};

export const chunkOf = (prefix: string, index: number, lines: readonly string[]): OutputChunk => {
  const text = Arr.join(lines, "\n");
  return {
    id: `${prefix}${String(index + ONE)}`,
    text,
    lines: lines.length,
    chars: Str.length(text),
  };
};

export const chunkOutput = (
  output: string,
  chunkLines: number,
  chunkChars: number,
): readonly OutputChunk[] => {
  const scaled = Math.max(chunkChars, Math.ceil(Str.length(output) / MAX_CHUNKS));
  const charLimit = choose(chunkChars > NONE, scaled, NONE);
  const groups = groupLines(splitLongLines(output), { lineLimit: chunkLines, charLimit });
  const merge = Math.max(ONE, Math.ceil(groups.length / MAX_CHUNKS));
  return pipe(
    groups,
    Arr.chunksOf(merge),
    Arr.map((merged, index) => chunkOf("c", index, Arr.flatten(merged))),
  );
};

const edgeLine = (chunk: Option.Option<OutputChunk>, pick: "first" | "last"): string =>
  pipe(
    chunk,
    Option.flatMap((found) => {
      const lines = linesOf(found.text);
      if (pick === "first") {
        return Arr.head(lines);
      }
      return Arr.last(lines);
    }),
    Option.getOrElse(() => ""),
  );

export const chunkBoundary = (chunks: readonly OutputChunk[], index: number): Boundary => ({
  first: index === NONE || isProtectedLine(edgeLine(Arr.get(chunks, index - ONE), "last")),
  last:
    index === chunks.length - ONE ||
    isProtectedLine(edgeLine(Arr.get(chunks, index + ONE), "first")),
});

const neighbours = (index: number, count: number): readonly number[] =>
  Arr.range(Math.max(NONE, index - ONE), Math.min(count - ONE, index + ONE));

export const protectedLines = (
  lines: readonly string[],
  boundary: Boundary,
): ReadonlySet<number> => {
  const edges = [...onlyIf(boundary.first, NONE), ...onlyIf(boundary.last, lines.length - ONE)];
  const around = pipe(
    lines,
    Arr.flatMap((line, index) => {
      if (isProtectedLine(line)) {
        return neighbours(index, lines.length);
      }
      return [];
    }),
  );
  return new Set([...edges, ...around]);
};

export const diagnosticsOf = (output: string): readonly string[] =>
  Arr.dedupe(
    pipe(
      linesOf(output),
      Arr.filter((line) => isProtectedLine(line)),
    ),
  );
