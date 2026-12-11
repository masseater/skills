import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import type { PlatformError } from "effect";
import { Base64 } from "effect/encoding";
import { parseFragment, serialize } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

import {
  DocumentError,
  isExternalLink,
  requireFile,
  resolveInside,
  safeLink,
} from "#/skills/gitbook-pages/scripts/links.ts";
import { parseSummary, placeEntries } from "#/skills/gitbook-pages/scripts/summary.ts";
import type { Placed } from "#/skills/gitbook-pages/scripts/summary.ts";

/** @hime5 cogload.gitbook-slides.deck.slide */
export interface Slide {
  readonly title: string;
  readonly group: Option.Option<string>;
  readonly source: string;
  readonly className: string;
  readonly body: string;
  readonly notes: string;
}

/** @hime5 cogload.gitbook-slides.deck.deck */
export interface Deck {
  readonly title: string;
  readonly slides: readonly Slide[];
  readonly css: string;
}

/** @hime5 cogload.gitbook-slides.deck.asset */
interface Asset {
  readonly here: string;
  readonly deckDir: string;
  readonly source: string;
}

/** @hime5 cogload.gitbook-slides.deck.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cogload.gitbook-slides.deck.asset-attrs */
const ASSET_ATTRS: ReadonlySet<string> = new Set(["src", "href"]);
/** @hime5 cogload.gitbook-slides.deck.media */
const MEDIA: Readonly<Record<string, string>> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

/** @hime5 cogload.gitbook-slides.deck.child-node */
type ChildNode = DefaultTreeAdapterTypes.ChildNode;
/** @hime5 cogload.gitbook-slides.deck.element */
type Element = DefaultTreeAdapterTypes.Element;

const isElement = (node: ChildNode): node is Element => "tagName" in node && "childNodes" in node;

const isWhitespaceText = (node: ChildNode): boolean =>
  "value" in node && Str.isEmpty(Str.trim(node.value));

const isLocalRef = (ref: string): boolean => Str.startsWith("#")(ref) || Str.startsWith("/")(ref);

const attrOf = (element: Element, name: string): Option.Option<string> =>
  pipe(
    Arr.findFirst(element.attrs, (attr) => attr.name === name),
    Option.map((attr) => attr.value),
  );

const isNotesAside = (node: ChildNode): node is Element =>
  isElement(node) &&
  node.tagName === "aside" &&
  Option.exists(attrOf(node, "class"), (value) => value === "notes");

const inlinedUrl = Effect.fn("inlinedUrl")(function* inlinedUrl(asset: Asset, ref: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const inside = yield* resolveInside(asset.here, ref, asset.source);
  const file = path.join(asset.deckDir, inside);
  const media = Rec.get(MEDIA, Str.toLowerCase(path.extname(file)));
  if (Option.isNone(media)) {
    return yield* DocumentError.make({
      reason: `${asset.source} links ${ref}; only images can be put in a single-file deck`,
    });
  }
  yield* requireFile(file, `${asset.source} links ${ref}, which does not exist`);
  const bytes = yield* fs.readFile(file);
  return `data:${media.value};base64,${Base64.encode(bytes)}`;
});

/** @hime5 cogload.gitbook-slides.deck.single-node */
const SINGLE_NODE = 1;

const rewriteNodeAssets = (
  node: ChildNode,
  asset: Asset,
): Effect.Effect<
  ChildNode,
  DocumentError | PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* rewrite() {
    if (!isElement(node)) {
      return node;
    }
    const attrs = yield* Effect.forEach(
      node.attrs,
      Effect.fn("rewriteAttr")(function* rewriteAttr(attr) {
        if (!ASSET_ATTRS.has(attr.name)) {
          return attr;
        }
        yield* safeLink(attr.value, asset.source);
        if (isExternalLink(attr.value) || isLocalRef(attr.value)) {
          return attr;
        }
        const value = yield* inlinedUrl(asset, attr.value);
        return { ...attr, value };
      }),
      sequential,
    );
    const childNodes = yield* Effect.forEach(
      node.childNodes,
      (child) => rewriteNodeAssets(child, asset),
      sequential,
    );
    return { ...node, attrs, childNodes };
  });

/** @hime5 cogload.gitbook-slides.deck.extracted-notes */
interface ExtractedNotes {
  readonly kept: readonly ChildNode[];
  readonly notes: Option.Option<Element>;
}

const extractChildNotes = (
  state: ExtractedNotes,
  child: ChildNode,
  recurse: (nodes: readonly ChildNode[]) => ExtractedNotes,
): ExtractedNotes => {
  if (Option.isNone(state.notes) && isNotesAside(child)) {
    return { kept: state.kept, notes: Option.some(child) };
  }
  if (isElement(child)) {
    const nested = recurse(child.childNodes);
    const notes = Option.orElse(state.notes, () => nested.notes);
    return { kept: [...state.kept, { ...child, childNodes: [...nested.kept] }], notes };
  }
  return { kept: [...state.kept, child], notes: state.notes };
};

const EMPTY_NOTES: ExtractedNotes = { kept: [], notes: Option.none() };

const extractNotes = (nodes: readonly ChildNode[]): ExtractedNotes =>
  Arr.reduce(nodes, EMPTY_NOTES, (state, child) => extractChildNotes(state, child, extractNotes));

const hasOnlyClassAttr = (element: Element): boolean =>
  pipe(
    element.attrs,
    Arr.every((attr) => attr.name === "class"),
  );

const parseSection = (text: string): Option.Option<Element> => {
  const meaningful = pipe(
    parseFragment(text).childNodes,
    Arr.filter((node) => !isWhitespaceText(node)),
  );
  if (meaningful.length !== SINGLE_NODE) {
    return Option.none();
  }
  const [only] = meaningful;
  if (Predicate.isUndefined(only) || !isElement(only) || only.tagName !== "section") {
    return Option.none();
  }
  return Option.liftPredicate(only, hasOnlyClassAttr);
};

const buildSlide = (
  section: Element,
  placed: Placed,
  rewrittenChildren: readonly ChildNode[],
): Slide => {
  const { kept, notes } = extractNotes(rewrittenChildren);
  return {
    title: placed.entry.title,
    group: placed.group,
    source: placed.entry.source,
    className: Option.getOrElse(attrOf(section, "class"), () => ""),
    body: Str.trim(serialize({ ...section, childNodes: [...kept] })),
    notes: Option.match(notes, {
      onNone: () => "",
      onSome: (aside) => Str.trim(serialize(aside)),
    }),
  };
};

const readSection = Effect.fn("readSection")(function* readSection(
  deckDir: string,
  source: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = yield* requireFile(
    path.join(deckDir, source),
    `SUMMARY.md links ${source}, which does not exist`,
  );
  const text = yield* fs.readFileString(file);
  const section = parseSection(text);
  if (Option.isNone(section)) {
    return yield* DocumentError.make({
      reason: `${source} must be one <section>, optionally with a class attribute`,
    });
  }
  return section.value;
});

const slideOf = Effect.fn("slideOf")(function* slideOf(deckDir: string, placed: Placed) {
  const path = yield* Path.Path;
  const { source } = placed.entry;
  const section = yield* readSection(deckDir, source);
  const asset: Asset = { here: path.dirname(source), deckDir, source };
  const rewrittenChildren = yield* Effect.forEach(
    section.childNodes,
    (child) => rewriteNodeAssets(child, asset),
    sequential,
  );
  return buildSlide(section, placed, rewrittenChildren);
});

const readOptional = Effect.fn("readOptional")(function* readOptional(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const present = yield* fs.exists(file);
  if (!present) {
    return "";
  }
  return yield* fs.readFileString(file);
});

/** @internal */
export const readDeck = Effect.fn("readDeck")(function* readDeck(deckDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const summaryPath = path.join(deckDir, "SUMMARY.md");
  yield* requireFile(summaryPath, `${summaryPath} does not exist`);
  const text = yield* fs.readFileString(summaryPath);
  const summary = yield* parseSummary(text);
  const slides = yield* Effect.forEach(
    placeEntries(summary),
    (placed) => slideOf(deckDir, placed),
    sequential,
  );
  const css = yield* readOptional(path.join(deckDir, "deck.css"));
  const title = pipe(
    Option.liftPredicate(summary.title, Str.isNonEmpty),
    Option.orElse(() => Option.map(Arr.head(slides), (slide) => slide.title)),
    Option.filter(Str.isNonEmpty),
    Option.getOrElse(() => "Slides"),
  );
  return { title, slides, css } satisfies Deck;
});
