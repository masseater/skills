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
      const nestedLists = Arr.filter(
        item.children,
        (child): child is List => child.type === "list",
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

export const parseSummary = Effect.fn("parseSummary")(function* parseSummary(text: string) {
  const tree = fromMarkdown(Str.replaceAll("\r\n", "\n")(text));
  let title = "";
  const groups: { title: Option.Option<string>; entries: readonly Entry[] }[] = [];

  for (const node of tree.children) {
    if (node.type === "heading" && node.depth <= MAX_GROUP_DEPTH) {
      const headingText = Str.trim(toString(node));
      if (node.depth === 1 && Str.isEmpty(title)) {
        title = headingText;
      } else {
        groups.push({ title: Option.some(headingText), entries: [] });
      }
    } else if (node.type === "list") {
      const entries = yield* entriesFromList(node);
      if (Arr.isReadonlyArrayNonEmpty(entries)) {
        const last = groups[groups.length - 1];
        if (last === undefined) {
          groups.push({ title: Option.none(), entries });
        } else {
          last.entries = [...last.entries, ...entries];
        }
      }
    }
  }

  const empty = pipe(
    groups,
    Arr.every((group) => Arr.isReadonlyArrayEmpty(group.entries)),
  );
  if (empty) {
    return yield* DocumentError.make({ reason: "SUMMARY.md links no pages" });
  }
  return { title, groups } satisfies Summary;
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
