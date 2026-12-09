import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import { Base64 } from "effect/encoding";

import { field, groupsOf } from "#/skills/gitbook-pages/scripts/inline.ts";
import {
  DocumentError,
  EXTERNAL_LINK,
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

/** @hime5 cogload.gitbook-slides.deck.notes */
const NOTES = /<aside\s+class="notes"\s*>(?<notes>[\s\S]*?)<\/aside>/iu;
/** @hime5 cogload.gitbook-slides.deck.section */
const SECTION =
  /^\s*<section(?:\s+class="(?<className>[^"]*)")?\s*>(?<body>[\s\S]*)<\/section>\s*$/iu;
/** @hime5 cogload.gitbook-slides.deck.asset-ref */
const ASSET_REF = /\b(?<attr>src|href)="(?<ref>[^"]+)"/gu;
/** @hime5 cogload.gitbook-slides.deck.local */
const LOCAL = /^#|^\//u;
/** @hime5 cogload.gitbook-slides.deck.start */
const START = 0;
/** @hime5 cogload.gitbook-slides.deck.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cogload.gitbook-slides.deck.media */
const MEDIA: Readonly<Record<string, string>> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const inlined = Effect.fn("inlined")(function* inlined(asset: Asset, attr: string, ref: string) {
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
  return `${attr}="data:${media.value};base64,${Base64.encode(bytes)}"`;
});

const replacementOf = Effect.fn("replacementOf")(function* replacementOf(
  asset: Asset,
  match: RegExpMatchArray,
) {
  const whole = Option.getOrElse(Arr.head(match), () => "");
  const groups = Option.getOrElse(Option.fromUndefinedOr(match.groups), () => ({}));
  const ref = field(groups, "ref");
  yield* safeLink(ref, asset.source);
  if (EXTERNAL_LINK.test(ref) || LOCAL.test(ref)) {
    return whole;
  }
  return yield* inlined(asset, field(groups, "attr"), ref);
});

const spliced = (
  html: string,
  matches: readonly RegExpMatchArray[],
  replacements: readonly string[],
): string => {
  const [end, pieces] = Arr.mapAccum(
    Arr.zip(matches, replacements),
    START,
    (from, [match, text]) => {
      const whole = Option.getOrElse(Arr.head(match), () => "");
      const at = Option.getOrElse(Option.fromUndefinedOr(match.index), () => from);
      return [at + Str.length(whole), `${Str.slice(from, at)(html)}${text}`];
    },
  );
  return `${Arr.join(pieces, "")}${Str.slice(end)(html)}`;
};

const inlineAssets = Effect.fn("inlineAssets")(function* inlineAssets(html: string, asset: Asset) {
  const matches = Arr.fromIterable(Str.matchAll(ASSET_REF)(html));
  const replacements = yield* Effect.forEach(
    matches,
    (match) => replacementOf(asset, match),
    sequential,
  );
  return spliced(html, matches, replacements);
});

const slideOf = Effect.fn("slideOf")(function* slideOf(deckDir: string, placed: Placed) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const { title, source } = placed.entry;
  const file = yield* requireFile(
    path.join(deckDir, source),
    `SUMMARY.md links ${source}, which does not exist`,
  );
  const text = yield* fs.readFileString(file);
  const section = groupsOf(SECTION, text);
  if (Option.isNone(section)) {
    return yield* DocumentError.make({
      reason: `${source} must be one <section>, optionally with a class attribute`,
    });
  }
  const raw = yield* inlineAssets(field(section.value, "body"), {
    here: path.dirname(source),
    deckDir,
    source,
  });
  return {
    title,
    group: placed.group,
    source,
    className: field(section.value, "className"),
    body: Str.trim(Str.replace(NOTES, "")(raw)),
    notes: groupsOf(NOTES, raw).pipe(
      Option.match({
        onNone: () => "",
        onSome: (groups) => field(groups, "notes"),
      }),
      Str.trim,
    ),
  } satisfies Slide;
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
