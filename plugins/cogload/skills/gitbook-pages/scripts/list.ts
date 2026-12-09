import { Array as Arr, Option, Order, String as Str, pipe } from "effect";

import { field, groupsOf } from "./inline.ts";
import { ITEM, NEXT, indentOf, isBlank, lineAt, startsBlock } from "./lines.ts";
import type { Block, Nested, Step } from "./lines.ts";

/** @hime5 cogload.gitbook-pages.list.digit */
const DIGIT = /\d/u;
/** @hime5 cogload.gitbook-pages.list.decimal */
const DECIMAL = 10;
/** @hime5 cogload.gitbook-pages.list.first */
const FIRST = 1;

/** @hime5 cogload.gitbook-pages.list.shape */
interface Shape {
  readonly base: number;
  readonly ordered: boolean;
}

/** @hime5 cogload.gitbook-pages.list.take */
interface Take {
  readonly start: boolean;
  readonly text: string;
}

/** @hime5 cogload.gitbook-pages.list.collected */
interface Collected {
  readonly items: readonly (readonly string[])[];
  readonly next: number;
}

const sameItem = (shape: Shape, line: string): Option.Option<string> =>
  pipe(
    groupsOf(ITEM, line),
    Option.filter(
      (groups) =>
        Str.length(field(groups, "indent")) === shape.base &&
        DIGIT.test(field(groups, "marker")) === shape.ordered,
    ),
    Option.map((groups) => {
      const content = field(groups, "content");
      const pad = Str.repeat(Str.length(line) - Str.length(content))(" ");
      return `${pad}${content}`;
    }),
  );

const continuesAfterBlank = (lines: readonly string[], index: number, shape: Shape): boolean =>
  pipe(
    Arr.drop(lines, index + NEXT),
    Arr.findFirst((line) => !isBlank(line)),
    Option.exists((line) => indentOf(line) > shape.base || Option.isSome(sameItem(shape, line))),
  );

const isLazy = (lines: readonly string[], index: number): boolean => {
  const line = lineAt(lines, index);
  return !ITEM.test(line) && !startsBlock(lines, index) && !isBlank(lineAt(lines, index - NEXT));
};

const takeAt = (lines: readonly string[], index: number, shape: Shape): Option.Option<Take> => {
  const line = lineAt(lines, index);
  const item = sameItem(shape, line);
  if (Option.isSome(item)) {
    return Option.some({ start: true, text: item.value });
  }
  if (isBlank(line)) {
    return Option.liftPredicate({ start: false, text: "" }, () =>
      continuesAfterBlank(lines, index, shape),
    );
  }
  const inside = indentOf(line) > shape.base || isLazy(lines, index);
  return Option.liftPredicate({ start: false, text: line }, () => inside);
};

const added = (
  items: readonly (readonly string[])[],
  take: Take,
): readonly (readonly string[])[] => {
  if (take.start) {
    return [...items, [take.text]];
  }
  return pipe(
    Arr.modify(items, items.length - NEXT, (item) => [...item, take.text]),
    Option.getOrElse(() => items),
  );
};

/** @hime5 cogload.gitbook-pages.list.scan */
interface Scan {
  readonly lines: readonly string[];
  readonly shape: Shape;
}

const collect = (scan: Scan, index: number, items: readonly (readonly string[])[]): Collected => {
  if (index >= scan.lines.length) {
    return { items, next: index };
  }
  return Option.match(takeAt(scan.lines, index, scan.shape), {
    onNone: (): Collected => ({ items, next: index }),
    onSome: (take): Collected => collect(scan, index + NEXT, added(items, take)),
  });
};

const itemBlocks = (item: readonly string[], nested: Nested): readonly Block[] => {
  const cut = pipe(
    item,
    Arr.filter((line) => !isBlank(line)),
    Arr.map(indentOf),
    Arr.match({
      onEmpty: () => Number.POSITIVE_INFINITY,
      onNonEmpty: (indents) => Arr.min(indents, Order.Number),
    }),
  );
  return nested(
    pipe(
      item,
      Arr.map((line) => Str.slice(Math.min(cut, indentOf(line)))(line)),
    ),
  );
};

const startOf = (marker: string, ordered: boolean): number => {
  if (ordered) {
    return Number.parseInt(marker, DECIMAL);
  }
  return FIRST;
};

export const listAt = (
  lines: readonly string[],
  index: number,
  nested: Nested,
): Option.Option<Step> =>
  pipe(
    groupsOf(ITEM, lineAt(lines, index)),
    Option.map((groups) => {
      const marker = field(groups, "marker");
      const ordered = DIGIT.test(marker);
      const shape = { base: Str.length(field(groups, "indent")), ordered };
      const { items, next } = collect({ lines, shape }, index, []);
      const list: Block = {
        type: "list",
        ordered,
        start: startOf(marker, ordered),
        items: pipe(
          items,
          Arr.map((item) => itemBlocks(item, nested)),
        ),
      };
      return { blocks: [list], next };
    }),
  );
