import { Array as Arr, Option, Order, Record as Rec, String as Str, pipe } from "effect";

/** @hime5 cogload.gitbook-pages.inline.inline */
export type Inline =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "code"; readonly text: string }
  | { readonly type: "strong"; readonly children: readonly Inline[] }
  | { readonly type: "em"; readonly children: readonly Inline[] }
  | { readonly type: "del"; readonly children: readonly Inline[] }
  | { readonly type: "link"; readonly href: string; readonly children: readonly Inline[] }
  | { readonly type: "image"; readonly src: string; readonly alt: string }
  | { readonly type: "break" };

/** @hime5 cogload.gitbook-pages.inline.groups */
export type Groups = Readonly<Record<string, string>>;
/** @hime5 cogload.gitbook-pages.inline.nested */
type Nested = (text: string) => readonly Inline[];

/** @hime5 cogload.gitbook-pages.inline.rule */
interface Rule {
  readonly pattern: RegExp;
  readonly make: (groups: Groups, nested: Nested) => Inline;
}

/** @hime5 cogload.gitbook-pages.inline.found */
interface Found {
  readonly index: number;
  readonly length: number;
  readonly inline: Inline;
}

/** @hime5 cogload.gitbook-pages.inline.start */
const START = 0;

/** @internal */
export const field = (groups: Groups, name: string): string =>
  pipe(
    Rec.get(groups, name),
    Option.flatMap((value: string | undefined) => Option.fromUndefinedOr(value)),
    Option.getOrElse(() => ""),
  );

/** @internal */
export const groupsOf = (pattern: RegExp, text: string): Option.Option<Groups> =>
  pipe(
    Option.fromNullishOr(pattern.exec(text)),
    Option.map((found): Groups =>
      Option.getOrElse(Option.fromUndefinedOr(found.groups), () => ({})),
    ),
  );

const RULES: readonly Rule[] = [
  {
    pattern: /\\(?<inner>[\\`*_{}[\]()#+\-.!|~<>])/u,
    make: (groups) => ({ type: "text", text: field(groups, "inner") }),
  },
  {
    pattern: /(?<ticks>`+)(?<inner>[\s\S]+?)\k<ticks>/u,
    make: (groups) => ({ type: "code", text: Str.trim(field(groups, "inner")) }),
  },
  {
    pattern: /!\[(?<alt>[^\]]*)\]\((?<src>[^)\s]+)\)/u,
    make: (groups) => ({ type: "image", alt: field(groups, "alt"), src: field(groups, "src") }),
  },
  {
    pattern: /\[(?<label>(?:[^[\]]|\[[^\]]*\])+)\]\((?<href>[^)\s]+)\)/u,
    make: (groups, nested) => ({
      type: "link",
      href: field(groups, "href"),
      children: nested(field(groups, "label")),
    }),
  },
  {
    pattern: /<(?<url>https?:\/\/[^>\s]+)>/u,
    make: (groups) => ({
      type: "link",
      href: field(groups, "url"),
      children: [{ type: "text", text: field(groups, "url") }],
    }),
  },
  {
    pattern: /\*\*(?<inner>[\s\S]+?)\*\*/u,
    make: (groups, nested) => ({ type: "strong", children: nested(field(groups, "inner")) }),
  },
  {
    pattern: /~~(?<inner>[\s\S]+?)~~/u,
    make: (groups, nested) => ({ type: "del", children: nested(field(groups, "inner")) }),
  },
  {
    pattern: /\*(?<inner>[^*\s][^*]*?)\*/u,
    make: (groups, nested) => ({ type: "em", children: nested(field(groups, "inner")) }),
  },
  {
    pattern: /(?<![\p{L}\p{N}])_(?<inner>[^_\s][^_]*?)_(?![\p{L}\p{N}])/u,
    make: (groups, nested) => ({ type: "em", children: nested(field(groups, "inner")) }),
  },
  { pattern: /\n/u, make: () => ({ type: "break" }) },
];

const foundBy = (rule: Rule, text: string, nested: Nested): Option.Option<Found> =>
  pipe(
    Option.fromNullishOr(rule.pattern.exec(text)),
    Option.map((match) => ({
      index: match.index,
      length: Arr.head(match).pipe(
        Option.getOrElse(() => ""),
        Str.length,
      ),
      inline: rule.make(
        Option.getOrElse(Option.fromUndefinedOr(match.groups), () => ({})),
        nested,
      ),
    })),
  );

const byIndex = Order.mapInput(Order.Number, (found: Found) => found.index);

const earliest = (text: string, nested: Nested): Option.Option<Found> =>
  pipe(
    RULES,
    Arr.map((rule) => foundBy(rule, text, nested)),
    Arr.getSomes,
    Arr.match({
      onEmpty: () => Option.none<Found>(),
      onNonEmpty: (all) => Option.some(Arr.min(all, byIndex)),
    }),
  );

const leadOf = (before: string): readonly Inline[] => {
  if (Str.isEmpty(before)) {
    return [];
  }
  return [{ type: "text", text: before }];
};

export const parseInline = (text: string): readonly Inline[] => {
  if (Str.isEmpty(text)) {
    return [];
  }
  return Option.match(earliest(text, parseInline), {
    onNone: (): readonly Inline[] => [{ type: "text", text }],
    onSome: (found): readonly Inline[] => [
      ...leadOf(Str.slice(START, found.index)(text)),
      found.inline,
      ...parseInline(Str.slice(found.index + found.length)(text)),
    ],
  });
};

const plainOf = (nodes: readonly Inline[]): string =>
  pipe(
    nodes,
    Arr.map((node): string => {
      if (node.type === "text" || node.type === "code") {
        return node.text;
      }
      if (node.type === "image") {
        return node.alt;
      }
      if (node.type === "break") {
        return " ";
      }
      return plainOf(node.children);
    }),
    Arr.join(""),
  );

export const plainText = (text: string): string => plainOf(parseInline(text));
