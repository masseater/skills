import { Array as Arr, Option, String as Str, pipe } from "effect";
import type { Blockquote, Node, PhrasingContent, RootContent, Table, TableCell } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

import { plainText } from "./inline.ts";
import type { Align, Block, CalloutKind } from "./lines.ts";
import { listBlockOf } from "./list.ts";

export type { Align, Block, CalloutKind } from "./lines.ts";

/** @hime5 cogload.gitbook-pages.markdown.next */
const NEXT = 1;
/** @hime5 cogload.gitbook-pages.markdown.ascii-max */
const ASCII_MAX = 127;
/** @hime5 cogload.gitbook-pages.markdown.alert-kinds */
const ALERT_KINDS: ReadonlyMap<string, CalloutKind> = new Map([
  ["[!NOTE]", "note"],
  ["[!TIP]", "tip"],
  ["[!IMPORTANT]", "important"],
  ["[!WARNING]", "warning"],
  ["[!CAUTION]", "caution"],
]);

const isWideChar = (char: string | undefined): boolean =>
  char !== undefined && (char.codePointAt(0) ?? 0) > ASCII_MAX;

const joinSoftLines = (text: string): string => {
  const lines = Str.split("\n")(text);
  return Arr.reduce(lines, "", (acc, line) => {
    const trimmed = Str.trim(line);
    if (Str.isEmpty(acc)) {
      return trimmed;
    }
    if (Str.isEmpty(trimmed)) {
      return acc;
    }
    const lastChar = acc[acc.length - 1];
    const firstChar = trimmed[0];
    const sep = isWideChar(lastChar) || isWideChar(firstChar) ? "" : " ";
    return `${acc}${sep}${trimmed}`;
  });
};

const rawSlice = (source: string, node: Node): string => {
  const { position } = node;
  if (position === undefined) {
    return "";
  }
  const start = position.start.offset;
  const end = position.end.offset;
  if (start === undefined || end === undefined) {
    return "";
  }
  return Str.slice(start, end)(source);
};

const rawChildrenSlice = (source: string, children: readonly PhrasingContent[]): string => {
  const first = children[0];
  const last = children[children.length - 1];
  if (
    first === undefined ||
    last === undefined ||
    first.position === undefined ||
    last.position === undefined
  ) {
    return "";
  }
  const start = first.position.start.offset;
  const end = last.position.end.offset;
  if (start === undefined || end === undefined) {
    return "";
  }
  return Str.slice(start, end)(source);
};

const rawCellText = (source: string, cell: TableCell): string =>
  pipe(rawChildrenSlice(source, cell.children), Str.replaceAll("\\|", "|"), Str.trim);

const alignOf = (value: "left" | "right" | "center" | null | undefined): Align => value ?? "none";

const tableBlockOf = (source: string, node: Table): Block => {
  const align = Arr.map(node.align ?? [], alignOf);
  const [headRow, ...bodyRows] = node.children;
  const head =
    headRow === undefined ? [] : Arr.map(headRow.children, (cell) => rawCellText(source, cell));
  const rows = Arr.map(bodyRows, (row) =>
    Arr.map(row.children, (cell) => rawCellText(source, cell)),
  );
  return { type: "table", align, head, rows };
};

const blockquoteBlockOf = (
  source: string,
  node: Blockquote,
  convert: (children: readonly RootContent[]) => readonly Block[],
): Block => {
  const first = node.children[0];
  if (first !== undefined && first.type === "paragraph") {
    const raw = rawChildrenSlice(source, first.children);
    const lines = Str.split("\n")(raw);
    const firstLine = Str.trim(lines[0] ?? "");
    const kind = ALERT_KINDS.get(Str.toUpperCase(firstLine));
    if (kind !== undefined) {
      const remainingLines = Arr.drop(lines, NEXT);
      const restParagraph: readonly Block[] = Arr.isReadonlyArrayNonEmpty(remainingLines)
        ? [{ type: "paragraph", text: joinSoftLines(Arr.join(remainingLines, "\n")) }]
        : [];
      const tailBlocks = convert(Arr.drop(node.children, NEXT));
      return { type: "callout", kind, children: [...restParagraph, ...tailBlocks] };
    }
  }
  return { type: "quote", children: convert(node.children) };
};

const convertNodes = (source: string, nodes: readonly RootContent[]): readonly Block[] => {
  const convert = (children: readonly RootContent[]): readonly Block[] =>
    convertNodes(source, children);

  return Arr.flatMap(nodes, (node): readonly Block[] => {
    switch (node.type) {
      case "heading":
        return [
          {
            type: "heading",
            level: node.depth,
            text: Str.trim(rawChildrenSlice(source, node.children)),
          },
        ];
      case "paragraph":
        return [
          { type: "paragraph", text: joinSoftLines(rawChildrenSlice(source, node.children)) },
        ];
      case "code":
        return [{ type: "code", lang: node.lang ?? "", text: node.value }];
      case "list":
        return [listBlockOf(node, convert)];
      case "blockquote":
        return [blockquoteBlockOf(source, node, convert)];
      case "table":
        return [tableBlockOf(source, node)];
      case "thematicBreak":
        return [{ type: "hr" }];
      case "html":
        return [{ type: "paragraph", text: Str.trim(rawSlice(source, node)) }];
      default:
        return [];
    }
  });
};

export const parseMarkdown = (source: string): readonly Block[] => {
  const normalized = Str.replaceAll("\r\n", "\n")(source);
  const tree = fromMarkdown(normalized, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });
  return convertNodes(normalized, tree.children);
};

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
