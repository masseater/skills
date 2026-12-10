import { Array as Arr } from "effect";
import type { List, RootContent } from "mdast";

import type { Block } from "./lines.ts";

/** @hime5 cogload.gitbook-pages.list.first */
const FIRST = 1;

export const listBlockOf = (
  node: List,
  convertChildren: (children: readonly RootContent[]) => readonly Block[],
): Block => ({
  type: "list",
  ordered: Boolean(node.ordered),
  start: node.ordered ? (node.start ?? FIRST) : FIRST,
  items: Arr.map(node.children, (item) => convertChildren(item.children)),
});
