import { Array as Arr, Option, pipe } from "effect";

import { choose, onlyIf } from "#hooks/index.ts";
import {
  bodyOf,
  definition,
  endLineOf,
  isDefinition,
  nameOf,
  rangeOf,
  startLineOf,
  wrapperOf,
} from "#jevgrep/python-nodes.ts";
import { walkNodes } from "#jevgrep/tree.ts";
import type { Node } from "#jevgrep/tree.ts";
import type { Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-python-units.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-python-units.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-python-units.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.jevgrep-python-units.neighbor-lines */
const NEIGHBOR_LINES = 40;
/** @hime5 cc-jev-pruner.jevgrep-python-units.header-lines */
const HEADER_LINES = 39;

/** @hime5 cc-jev-pruner.jevgrep-python-units.named-range */
export interface NamedRange extends Range {
  readonly name: string;
  readonly ownerHeaders: readonly Range[];
}

/** @hime5 cc-jev-pruner.jevgrep-python-units.owner */
interface Owner {
  readonly name: string;
  readonly headers: readonly Range[];
}

const contextUnit = (owner: Owner, startLine: number, endLine: number): readonly NamedRange[] =>
  onlyIf(startLine <= endLine, {
    name: `${owner.name}.context`,
    startLine,
    endLine,
    ownerHeaders: owner.headers,
  });

/** @hime5 cc-jev-pruner.jevgrep-python-units.item */
type Item =
  | { readonly kind: "unit"; readonly unit: NamedRange }
  | { readonly kind: "node"; readonly node: Node; readonly owner: Owner };

const units = (ranges: readonly NamedRange[]): readonly Item[] =>
  pipe(
    ranges,
    Arr.map((unit) => ({ kind: "unit", unit }) as const),
  );

const childItems = (own: Owner, cursor: number, child: Node): readonly Item[] => [
  ...units(contextUnit(own, cursor, startLineOf(child) - ONE)),
  { kind: "node", node: child, owner: { name: `${own.name}.`, headers: own.headers } },
];

const classItems = (
  range: Range,
  owner: Owner,
  children: readonly [Node, ...Node[]],
): readonly Item[] => {
  const first = startLineOf(Arr.headNonEmpty(children));
  const headers = choose(
    first > range.startLine,
    [...owner.headers, { startLine: range.startLine, endLine: first - ONE }],
    owner.headers,
  );
  const own = { name: owner.name, headers };
  const items: Item[] = [];
  let cursor = range.startLine;
  for (const child of children) {
    items.push(...childItems(own, cursor, child));
    cursor = endLineOf(child) + ONE;
  }
  return [...items, ...units(contextUnit(own, cursor, range.endLine))];
};

const itemsOf = (wrapped: Node, inner: Node, parent: Owner): readonly Item[] => {
  const name = `${parent.name}${nameOf(inner)}`;
  const range = rangeOf(wrapped);
  const children = pipe(bodyOf(inner), Arr.filter(isDefinition));
  if (inner.type === "class_definition" && Arr.isReadonlyArrayNonEmpty(children)) {
    return classItems(range, { name, headers: parent.headers }, children);
  }
  return units([{ name, ...range, ownerHeaders: parent.headers }]);
};

const expanded = (node: Node, owner: Owner): readonly Item[] =>
  pipe(
    Option.some(node),
    Option.filter(isDefinition),
    Option.flatMap(definition),
    Option.match({
      onNone: (): readonly Item[] => [],
      onSome: (inner) => itemsOf(node, inner, owner),
    }),
  );

export const inspectPython = (root: Node): readonly NamedRange[] => {
  const owner: Owner = { name: "", headers: [] };
  const stack: Item[] = pipe(
    root.namedChildren,
    Arr.map((node): Item => ({ kind: "node", node, owner })),
    Arr.reverse,
  );
  const found: NamedRange[] = [];
  while (Arr.isReadonlyArrayNonEmpty(stack)) {
    for (const item of Option.toArray(Option.fromUndefinedOr(stack.pop()))) {
      if (item.kind === "unit") {
        found.push(item.unit);
      } else {
        stack.push(...Arr.reverse(expanded(item.node, item.owner)));
      }
    }
  }
  return found;
};

const overlaps = (ranges: readonly Range[], range: Range): boolean =>
  pipe(
    ranges,
    Arr.some((span) => span.startLine <= range.endLine && span.endLine >= range.startLine),
  );

const methodOwner = (wrapped: Node): Option.Option<Node> => {
  if (wrapped.type === "function_definition" && wrapperOf(wrapped) !== wrapped) {
    return Option.none();
  }
  return pipe(
    definition(wrapped),
    Option.filter((inner) => inner.type === "function_definition"),
    Option.flatMap(() => Option.fromNullishOr(wrapped.parent)),
    Option.flatMap((block) => Option.fromNullishOr(block.parent)),
    Option.filter((owner) => owner.type === "class_definition"),
  );
};

const ownerHeader = (owner: Node, siblings: readonly Node[]): readonly Range[] => {
  const start = startLineOf(wrapperOf(owner));
  const end = Math.min(
    ...pipe(
      siblings,
      Arr.map((sibling) => startLineOf(sibling) - ONE),
    ),
    start + HEADER_LINES,
  );
  return onlyIf(start <= end, { startLine: start, endLine: end });
};

const nearSiblings = (wrapped: Node, siblings: readonly Node[]): readonly Range[] => {
  const index = Option.getOrElse(
    pipe(
      siblings,
      Arr.findFirstIndex((sibling) => sibling.id === wrapped.id),
    ),
    () => -ONE,
  );
  const from = Math.max(NONE, index - ONE);
  return pipe(
    siblings,
    Arr.drop(from),
    Arr.take(index + TWO - from),
    Arr.filter((sibling) => sibling.id !== wrapped.id),
    Arr.map(rangeOf),
    Arr.filter((range) => range.endLine - range.startLine + ONE <= NEIGHBOR_LINES),
  );
};

export const neighborhood = (root: Node, ranges: readonly Range[]): readonly Range[] =>
  pipe(
    walkNodes(root),
    Arr.flatMap((wrapped) =>
      pipe(
        methodOwner(wrapped),
        Option.filter(() => overlaps(ranges, rangeOf(wrapped))),
        Option.match({
          onNone: (): readonly Range[] => [],
          onSome: (owner) => {
            const siblings = pipe(bodyOf(owner), Arr.filter(isDefinition));
            return [...ownerHeader(owner, siblings), ...nearSiblings(wrapped, siblings)];
          },
        }),
      ),
    ),
  );
