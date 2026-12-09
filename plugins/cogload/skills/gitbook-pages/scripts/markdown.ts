import { Array as Arr, Option, String as Str, pipe } from "effect";

import { field, groupsOf, plainText } from "./inline.ts";
import {
  FENCE,
  HEADING,
  HR,
  ITEM,
  NEXT,
  QUOTE,
  indentOf,
  isBlank,
  joinLines,
  lineAt,
  startsBlock,
  tableAt,
} from "./lines.ts";
import type { Block, CalloutKind, Nested, Step } from "./lines.ts";
import { listAt } from "./list.ts";

export type { Align, Block, CalloutKind } from "./lines.ts";

/** @hime5 cogload.gitbook-pages.markdown.start */
const START = 0;
/** @hime5 cogload.gitbook-pages.markdown.alert */
const ALERT = /^\[!(?<kind>NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/iu;
/** @hime5 cogload.gitbook-pages.markdown.kinds */
const KINDS: ReadonlySet<string> = new Set(["note", "tip", "important", "warning", "caution"]);

/** @hime5 cogload.gitbook-pages.markdown.reader */
type Reader = (lines: readonly string[], index: number, nested: Nested) => Option.Option<Step>;

const blank: Reader = (lines, index) =>
  Option.liftPredicate({ blocks: [], next: index + NEXT }, () => isBlank(lineAt(lines, index)));

const fenceEnd = (lines: readonly string[], from: number, marker: string): number =>
  pipe(
    Arr.findFirstIndex(Arr.drop(lines, from), (line) => Str.startsWith(marker)(Str.trim(line))),
    Option.map((offset) => from + offset),
    Option.getOrElse(() => lines.length),
  );

const fence: Reader = (lines, index) =>
  pipe(
    groupsOf(FENCE, lineAt(lines, index)),
    Option.map((groups) => {
      const pad = Str.length(field(groups, "pad"));
      const end = fenceEnd(lines, index + NEXT, field(groups, "marker"));
      const body = pipe(
        Arr.take(Arr.drop(lines, index + NEXT), end - index - NEXT),
        Arr.map((line) => Str.slice(Math.min(pad, indentOf(line)))(line)),
      );
      const code: Block = { type: "code", lang: field(groups, "lang"), text: Arr.join(body, "\n") };
      return { blocks: [code], next: end + NEXT };
    }),
  );

const heading: Reader = (lines, index) =>
  pipe(
    groupsOf(HEADING, lineAt(lines, index)),
    Option.map((groups) => ({
      blocks: [
        {
          type: "heading",
          level: Str.length(field(groups, "hashes")),
          text: field(groups, "text"),
        },
      ],
      next: index + NEXT,
    })),
  );

const rule: Reader = (lines, index) => {
  const line = lineAt(lines, index);
  const block: Block = { type: "hr" };
  return Option.liftPredicate(
    { blocks: [block], next: index + NEXT },
    () => HR.test(line) && !ITEM.test(line),
  );
};

const kindOf = (text: string): Option.Option<CalloutKind> =>
  pipe(
    groupsOf(ALERT, Str.trim(text)),
    Option.map((groups) => Str.toLowerCase(field(groups, "kind"))),
    Option.filter((kind): kind is CalloutKind => KINDS.has(kind)),
  );

const quoteBlock = (body: readonly string[], nested: Nested): Block =>
  pipe(
    kindOf(lineAt(body, START)),
    Option.match({
      onNone: (): Block => ({ type: "quote", children: nested(body) }),
      onSome: (kind): Block => ({ type: "callout", kind, children: nested(Arr.drop(body, NEXT)) }),
    }),
  );

const quote: Reader = (lines, index, nested) => {
  const body = pipe(
    Arr.drop(lines, index),
    Arr.takeWhile((line) => QUOTE.test(line)),
    Arr.map(Str.replace(QUOTE, "")),
  );
  return Option.liftPredicate(
    { blocks: [quoteBlock(body, nested)], next: index + body.length },
    () => Arr.isReadonlyArrayNonEmpty(body),
  );
};

const paragraph: Reader = (lines, index) => {
  const rest = pipe(
    Arr.drop(lines, index + NEXT),
    Arr.takeWhile((line, offset) => !isBlank(line) && !startsBlock(lines, index + NEXT + offset)),
  );
  const text = joinLines([lineAt(lines, index), ...rest]);
  return Option.some({ blocks: [{ type: "paragraph", text }], next: index + NEXT + rest.length });
};

const READERS: readonly Reader[] = [blank, fence, heading, rule, quote, listAt, tableAt, paragraph];

const blocksFrom = (lines: readonly string[], index: number, nested: Nested): readonly Block[] => {
  if (index >= lines.length) {
    return [];
  }
  const step = pipe(
    READERS,
    Arr.findFirst((reader) => reader(lines, index, nested)),
    Option.getOrElse((): Step => ({ blocks: [], next: index + NEXT })),
  );
  return [...step.blocks, ...blocksFrom(lines, step.next, nested)];
};

export const parseBlocks = (lines: readonly string[]): readonly Block[] =>
  blocksFrom(lines, START, parseBlocks);

export const parseMarkdown = (source: string): readonly Block[] =>
  pipe(
    source,
    Str.replaceAll("\r\n", "\n"),
    Str.replaceAll("\t", "    "),
    Str.split("\n"),
    parseBlocks,
  );

const topHeading = (block: Block): Option.Option<string> => {
  if (block.type === "heading" && block.level === NEXT) {
    return Option.some(plainText(block.text));
  }
  return Option.none();
};

export const splitTitle = (
  blocks: readonly Block[],
  fallback: string,
): readonly [string, readonly Block[]] =>
  pipe(
    Arr.head(blocks),
    Option.flatMap(topHeading),
    Option.match({
      onNone: () => [fallback, blocks] as const,
      onSome: (title) => [title, Arr.drop(blocks, NEXT)] as const,
    }),
  );
