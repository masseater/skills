import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { plainText } from "./inline.ts";
import type { Block } from "./lines.ts";

export interface TocEntry {
  readonly id: string;
  readonly text: string;
  readonly level: number;
}

type Heading = Extract<Block, { readonly type: "heading" }>;
type Seen = Readonly<Record<string, number>>;

const NOT_WORD = /[^\p{L}\p{N}\s_-]/gu;
const SPACES = /\s+/gu;
const FIRST = 0;
const NEXT = 1;
const SECTION = 2;
const SUBSECTION = 3;
const TOC_LEVELS: ReadonlySet<number> = new Set([SECTION, SUBSECTION]);

const childrenOf = (block: Block): readonly Block[] => {
  if (block.type === "list") {
    return Arr.flatten(block.items);
  }
  if (block.type === "quote" || block.type === "callout") {
    return block.children;
  }
  return [];
};

const headingsIn = (blocks: readonly Block[]): readonly Heading[] =>
  pipe(
    blocks,
    Arr.flatMap((block): readonly Heading[] => {
      if (block.type === "heading") {
        return [block];
      }
      return headingsIn(childrenOf(block));
    }),
  );

const baseOf = (text: string): string =>
  pipe(
    Str.trim(text),
    Str.toLowerCase,
    Str.replaceAll(NOT_WORD, ""),
    Str.replaceAll(SPACES, "-"),
    Option.liftPredicate(Str.isNonEmpty),
    Option.getOrElse(() => "section"),
  );

const slugged = (seen: Seen, heading: Heading): readonly [Seen, string] => {
  const base = baseOf(plainText(heading.text));
  const count = Option.getOrElse(Rec.get(seen, base), () => FIRST);
  const next = Rec.set(seen, base, count + NEXT);
  if (count === FIRST) {
    return [next, base];
  }
  return [next, `${base}-${count + NEXT}`];
};

export interface Outline {
  readonly idOf: (heading: Block) => string;
  readonly toc: readonly TocEntry[];
}

export const outlineOf = (blocks: readonly Block[]): Outline => {
  const headings = headingsIn(blocks);
  const [, ids] = Arr.mapAccum(headings, {}, slugged);
  const byHeading = new Map<Block, string>(Arr.zip(headings, ids));
  const toc = pipe(
    Arr.zip(headings, ids),
    Arr.filter(([heading]) => TOC_LEVELS.has(heading.level)),
    Arr.map(([heading, id]) => ({ id, text: plainText(heading.text), level: heading.level })),
  );
  return {
    idOf: (heading) => Option.getOrElse(Option.fromUndefinedOr(byHeading.get(heading)), () => ""),
    toc,
  };
};
