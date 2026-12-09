import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { field, groupsOf, plainText } from "./inline.ts";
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

/** @hime5 cogload.gitbook-pages.summary.item */
interface Item {
  readonly indent: number;
  readonly title: string;
  readonly source: string;
}

/** @hime5 cogload.gitbook-pages.summary.draft */
interface Draft {
  readonly title: string;
  readonly groups: readonly {
    readonly title: Option.Option<string>;
    readonly items: readonly Item[];
  }[];
}

/** @hime5 cogload.gitbook-pages.summary.heading */
const HEADING = /^(?<hashes>#{1,3})\s+(?<text>.+?)\s*$/u;
/** @hime5 cogload.gitbook-pages.summary.link-item */
const LINK_ITEM = /^(?<indent>\s*)[-*+]\s+\[(?<title>[^\]]+)\]\((?<source>[^)\s]+)\)\s*$/u;
/** @hime5 cogload.gitbook-pages.summary.sequential */
const sequential = { concurrency: 1 } as const;

const headed = (draft: Draft, hashes: string, text: string): Draft => {
  if (hashes === "#" && Str.isEmpty(draft.title)) {
    return { ...draft, title: text };
  }
  return { ...draft, groups: [...draft.groups, { title: Option.some(text), items: [] }] };
};

const listed = (draft: Draft, item: Item): Draft => {
  const groups = Arr.match(draft.groups, {
    onEmpty: () => [{ title: Option.none<string>(), items: [item] }],
    onNonEmpty: (some) =>
      Arr.modifyLastNonEmpty(some, (group) => ({ ...group, items: [...group.items, item] })),
  });
  return { ...draft, groups };
};

const itemOf = Effect.fn("itemOf")(function* itemOf(groups: Readonly<Record<string, string>>) {
  const source = yield* decodePath(field(groups, "source"));
  return {
    indent: Str.length(field(groups, "indent")),
    title: plainText(field(groups, "title")),
    source,
  } satisfies Item;
});

/** @hime5 cogload.gitbook-pages.summary.token */
type Token =
  | { readonly kind: "heading"; readonly hashes: string; readonly text: string }
  | { readonly kind: "item"; readonly item: Item }
  | { readonly kind: "other" };

const tokenOf = Effect.fn("tokenOf")(function* tokenOf(line: string) {
  const heading = groupsOf(HEADING, line);
  if (Option.isSome(heading)) {
    const { hashes, text } = {
      hashes: field(heading.value, "hashes"),
      text: field(heading.value, "text"),
    };
    return { kind: "heading", hashes, text } satisfies Token;
  }
  const link = groupsOf(LINK_ITEM, line);
  if (Option.isNone(link)) {
    return { kind: "other" } satisfies Token;
  }
  const item = yield* itemOf(link.value);
  return { kind: "item", item } satisfies Token;
});

const stepped = (draft: Draft, token: Token): Draft => {
  if (token.kind === "heading") {
    return headed(draft, token.hashes, token.text);
  }
  if (token.kind === "item") {
    return listed(draft, token.item);
  }
  return draft;
};

const treeOf = (items: readonly Item[]): readonly Entry[] =>
  Arr.match(items, {
    onEmpty: (): readonly Entry[] => [],
    onNonEmpty: ([first, ...rest]) => {
      const nested = pipe(
        rest,
        Arr.takeWhile((item) => item.indent > first.indent),
      );
      const entry = { title: first.title, source: first.source, children: treeOf(nested) };
      return [entry, ...treeOf(Arr.drop(rest, nested.length))];
    },
  });

export const parseSummary = Effect.fn("parseSummary")(function* parseSummary(text: string) {
  const lines = pipe(text, Str.replaceAll("\r\n", "\n"), Str.split("\n"));
  const start: Draft = { title: "", groups: [] };
  const tokens: readonly Token[] = yield* Effect.forEach(lines, tokenOf, sequential);
  const [draft] = Arr.mapAccum(tokens, start, (state, token) => [stepped(state, token), token]);
  const groups = pipe(
    draft.groups,
    Arr.map((group) => ({ title: group.title, entries: treeOf(group.items) })),
  );
  const empty = pipe(
    groups,
    Arr.every((group) => Arr.isReadonlyArrayEmpty(group.entries)),
  );
  if (empty) {
    return yield* DocumentError.make({ reason: "SUMMARY.md links no pages" });
  }
  return { title: draft.title, groups } satisfies Summary;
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
