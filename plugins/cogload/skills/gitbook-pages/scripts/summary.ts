import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";
import type { Link, List, ListItem } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";

import { DocumentError, decodePath } from "./links.ts";

/** @hime5 cogload.gitbook-pages.summary.entry */
export interface Entry {
  readonly title: string;
  readonly source: string;
  readonly children: readonly Entry[];
}

/** @hime5 cogload.gitbook-pages.summary.group */
export interface Group {
  readonly title: Option.Option<string>;
  readonly entries: readonly Entry[];
}

/** @hime5 cogload.gitbook-pages.summary.summary */
export interface Summary {
  readonly title: string;
  readonly groups: readonly Group[];
}

/** @hime5 cogload.gitbook-pages.summary.placed */
export interface Placed {
  readonly entry: Entry;
  readonly group: Option.Option<string>;
  readonly trail: readonly string[];
}

/** @hime5 cogload.gitbook-pages.summary.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cogload.gitbook-pages.summary.title-depth */
const TITLE_DEPTH = 1;
/** @hime5 cogload.gitbook-pages.summary.max-group-depth */
const MAX_GROUP_DEPTH = 3;

const firstLinkOf = (item: ListItem): Option.Option<Link> => {
  for (const child of item.children) {
    if (child.type === "paragraph") {
      for (const phrasing of child.children) {
        if (phrasing.type === "link") {
          return Option.some(phrasing);
        }
      }
    }
  }
  return Option.none();
};

const entriesFromList = (list: List): Effect.Effect<readonly Entry[], DocumentError> =>
  Effect.forEach(
    list.children,
    Effect.fn("entryFromListItem")(function* entryFromListItem(item: ListItem) {
      const link = firstLinkOf(item);
      if (Option.isNone(link)) {
        return Option.none<Entry>();
      }
      const source = yield* decodePath(link.value.url);
      const nestedLists = pipe(
        item.children,
        Arr.filter((child): child is List => child.type === "list"),
      );
      const nestedEntries = yield* Effect.forEach(nestedLists, entriesFromList, sequential);
      return Option.some<Entry>({
        title: toString(link.value),
        source,
        children: Arr.flatten(nestedEntries),
      });
    }),
    sequential,
  ).pipe(Effect.map(Arr.getSomes));

const appendGroupEntries = (
  groups: readonly Group[],
  entries: readonly Entry[],
): readonly Group[] => {
  if (Arr.isReadonlyArrayEmpty(entries)) {
    return groups;
  }
  const last = Arr.last(groups);
  if (Option.isNone(last)) {
    return [{ title: Option.none(), entries }];
  }
  return [
    ...Arr.dropRight(groups, TITLE_DEPTH),
    { title: last.value.title, entries: [...last.value.entries, ...entries] },
  ];
};

const stepSummary = Effect.fn("stepSummary")(function* stepSummary(
  state: Summary,
  node: ReturnType<typeof fromMarkdown>["children"][number],
) {
  if (node.type === "heading" && node.depth <= MAX_GROUP_DEPTH) {
    const headingText = Str.trim(toString(node));
    if (node.depth === TITLE_DEPTH && Str.isEmpty(state.title)) {
      return { ...state, title: headingText };
    }
    return {
      ...state,
      groups: [...state.groups, { title: Option.some(headingText), entries: [] }],
    };
  }
  if (node.type === "list") {
    const entries = yield* entriesFromList(node);
    return { ...state, groups: appendGroupEntries(state.groups, entries) };
  }
  return state;
});

export const parseSummary = Effect.fn("parseSummary")(function* parseSummary(text: string) {
  const tree = fromMarkdown(Str.replaceAll("\r\n", "\n")(text));
  const summary = yield* Effect.reduce(
    tree.children,
    (): Summary => ({ title: "", groups: [] }),
    stepSummary,
  );
  const empty = pipe(
    summary.groups,
    Arr.every((group) => Arr.isReadonlyArrayEmpty(group.entries)),
  );
  if (empty) {
    return yield* DocumentError.make({ reason: "SUMMARY.md links no pages" });
  }
  return summary;
});

const placed = (
  entries: readonly Entry[],
  group: Option.Option<string>,
  trail: readonly string[],
): readonly Placed[] =>
  pipe(
    entries,
    Arr.flatMap((entry) => [
      { entry, group, trail },
      ...placed(entry.children, group, [...trail, entry.title]),
    ]),
  );

export const placeEntries = (summary: Summary): readonly Placed[] =>
  pipe(
    summary.groups,
    Arr.flatMap((group) => placed(group.entries, group.title, Option.toArray(group.title))),
  );
