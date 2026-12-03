import { Array as Arr, Option, String as Str, pipe } from "effect";

export type CalloutKind = "note" | "tip" | "important" | "warning" | "caution";
export type Align = "left" | "center" | "right" | "none";

export type Block =
  | { readonly type: "heading"; readonly level: number; readonly text: string }
  | { readonly type: "paragraph"; readonly text: string }
  | { readonly type: "code"; readonly lang: string; readonly text: string }
  | {
      readonly type: "list";
      readonly ordered: boolean;
      readonly start: number;
      readonly items: readonly (readonly Block[])[];
    }
  | { readonly type: "quote"; readonly children: readonly Block[] }
  | { readonly type: "callout"; readonly kind: CalloutKind; readonly children: readonly Block[] }
  | {
      readonly type: "table";
      readonly align: readonly Align[];
      readonly head: readonly string[];
      readonly rows: readonly (readonly string[])[];
    }
  | { readonly type: "hr" };

export type Nested = (lines: readonly string[]) => readonly Block[];

export interface Step {
  readonly blocks: readonly Block[];
  readonly next: number;
}

export const NEXT = 1;
const HEAD_AND_RULE = 2;

export const FENCE = /^(?<pad>\s*)(?<marker>`{3,}|~{3,})\s*(?<lang>[^\s`]*)/u;
export const HEADING = /^(?<hashes>#{1,6})\s+(?<text>.*?)\s*#*\s*$/u;
export const HR = /^\s*(?<mark>[-*_])(?:\s*\k<mark>){2,}\s*$/u;
export const QUOTE = /^\s*>\s?/u;
export const ITEM = /^(?<indent>\s*)(?<marker>[-*+]|\d+[.)])\s+(?<content>.*)$/u;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/u;
const HARD_BREAK = / {2}$|\\$/u;
const WIDE_END = /\P{ASCII}$/u;
const WIDE_START = /^\P{ASCII}/u;
const EDGE_PIPES = /^\||(?<!\\)\|$/gu;
const CELL_SEPARATOR = /(?<!\\)\|/u;

export const lineAt = (lines: readonly string[], index: number): string =>
  Option.getOrElse(Arr.get(lines, index), () => "");

export const isBlank = (line: string): boolean => Str.isEmpty(Str.trim(line));

export const indentOf = (line: string): number =>
  Str.length(line) - Str.length(Str.trimStart(line));

const isTableStart = (lines: readonly string[], index: number): boolean =>
  Str.includes("|")(lineAt(lines, index)) && TABLE_RULE.test(lineAt(lines, index + NEXT));

export const startsBlock = (lines: readonly string[], index: number): boolean => {
  const line = lineAt(lines, index);
  return (
    pipe(
      [FENCE, HEADING, HR, QUOTE, ITEM],
      Arr.some((pattern) => pattern.test(line)),
    ) || isTableStart(lines, index)
  );
};

const joinTwo = (joined: string, line: string): string => {
  const next = Str.trim(line);
  if (Str.isEmpty(joined)) {
    return next;
  }
  if (HARD_BREAK.test(joined)) {
    return `${Str.replace(HARD_BREAK, "")(joined)}\n${next}`;
  }
  if (WIDE_END.test(joined) && WIDE_START.test(next)) {
    return `${joined}${next}`;
  }
  return `${joined} ${next}`;
};

export const joinLines = (lines: readonly string[]): string => {
  const [joined] = Arr.mapAccum(lines, "", (state, line) => [joinTwo(state, line), line]);
  return joined;
};

const splitRow = (line: string): readonly string[] =>
  pipe(
    Str.trim(line),
    Str.replaceAll(EDGE_PIPES, ""),
    Str.split(CELL_SEPARATOR),
    Arr.map((cell) => Str.replaceAll(String.raw`\|`, "|")(Str.trim(cell))),
  );

const alignOf = (cell: string): Align => {
  const left = Str.startsWith(":")(cell);
  const right = Str.endsWith(":")(cell);
  if (left && right) {
    return "center";
  }
  if (right) {
    return "right";
  }
  if (left) {
    return "left";
  }
  return "none";
};

export const tableAt = (lines: readonly string[], index: number): Option.Option<Step> => {
  if (!isTableStart(lines, index)) {
    return Option.none();
  }
  const rows = pipe(
    Arr.drop(lines, index + HEAD_AND_RULE),
    Arr.takeWhile((line) => !isBlank(line) && Str.includes("|")(line)),
  );
  const table: Block = {
    type: "table",
    align: pipe(splitRow(lineAt(lines, index + NEXT)), Arr.map(alignOf)),
    head: splitRow(lineAt(lines, index)),
    rows: pipe(rows, Arr.map(splitRow)),
  };
  return Option.some({ blocks: [table], next: index + HEAD_AND_RULE + rows.length });
};
