import { Array as Arr, Effect, FileSystem, Option, Path, String as Str, pipe } from "effect";

import { renderBody } from "./content.ts";
import { DocumentError } from "./links.ts";
import { parseMarkdown, splitTitle } from "./markdown.ts";
import { Page } from "./page.ts";
import type { Link, NavGroup, NavItem } from "./page.ts";
import { resolveLinks } from "./resolve.ts";
import type { Place } from "./resolve.ts";
import { parseSummary, placeEntries } from "./summary.ts";
import type { Entry, Summary } from "./summary.ts";
import { FONTS, SCRIPT, STYLE } from "./theme.ts";

/** @hime5 cogload.gitbook-pages.site.built */
export interface Built {
  readonly files: readonly (readonly [string, string])[];
  readonly assets: readonly (readonly [string, string])[];
}

/** @hime5 cogload.gitbook-pages.site.flat */
interface Flat {
  readonly entry: Entry;
  readonly file: string;
  readonly trail: readonly string[];
}

/** @hime5 cogload.gitbook-pages.site.next */
const NEXT = 1;
/** @hime5 cogload.gitbook-pages.site.first */
const FIRST = 0;
/** @hime5 cogload.gitbook-pages.site.last-offset */
const LAST_OFFSET = -1;
/** @hime5 cogload.gitbook-pages.site.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cogload.gitbook-pages.site.unsafe */
const UNSAFE = /[^A-Za-z0-9_-]/gu;

const stripMarkdownExtension = (source: string): string => {
  const lower = Str.toLowerCase(source);
  if (Str.endsWith(".md")(lower) && lower !== ".md" && !Str.endsWith("/.md")(lower)) {
    return Str.slice(FIRST, -".md".length)(source);
  }
  return source;
};

const trimEdgeDashes = (value: string): string => {
  let current = value;
  while (Str.startsWith("-")(current)) {
    current = Str.slice(NEXT)(current);
  }
  while (Str.endsWith("-")(current)) {
    current = Str.slice(FIRST, LAST_OFFSET)(current);
  }
  return current;
};

const uniqueName = (name: string, index: number, used: ReadonlySet<string>): string => {
  if (used.has(`${name}.html`)) {
    return uniqueName(`${name}-${index + NEXT}`, index, used);
  }
  return `${name}.html`;
};

const fileNameOf = (source: string, index: number, used: ReadonlySet<string>): string => {
  if (index === FIRST) {
    return "index.html";
  }
  const base = pipe(
    source,
    stripMarkdownExtension,
    Str.replaceAll("\\", "/"),
    Str.split("/"),
    Arr.filter(Str.isNonEmpty),
    Arr.join("-"),
    Str.replaceAll(UNSAFE, ""),
    trimEdgeDashes,
  );
  const name = pipe(
    Option.liftPredicate(base, (value) => value !== "" && value !== "index"),
    Option.getOrElse(() => `page-${index + NEXT}`),
  );
  return uniqueName(name, index, used);
};

const flatten = (summary: Summary): readonly Flat[] => {
  const none: ReadonlySet<string> = new Set();
  const [, pages] = Arr.mapAccum(
    placeEntries(summary),
    none,
    (used, { entry, trail }, index): readonly [ReadonlySet<string>, Flat] => {
      const file = fileNameOf(entry.source, index, used);
      return [new Set([...used, file]), { entry, file, trail }];
    },
  );
  return pages;
};

const navOf = (entries: readonly Entry[], fileOf: (source: string) => string): readonly NavItem[] =>
  pipe(
    entries,
    Arr.map((entry) => ({
      title: entry.title,
      file: fileOf(entry.source),
      children: navOf(entry.children, fileOf),
    })),
  );

/** @hime5 cogload.gitbook-pages.site.site */
interface Site {
  readonly sourceDir: string;
  readonly summary: Summary;
  readonly pages: readonly Flat[];
  readonly groups: readonly NavGroup[];
  readonly bySource: ReadonlyMap<string, string>;
}

const neighbour = (pages: readonly Flat[], index: number): Option.Option<Link> =>
  pipe(
    Arr.get(pages, index),
    Option.map((other) => ({ title: other.entry.title, file: other.file })),
  );

const readPage = Effect.fn("readPage")(function* readPage(site: Site, page: Flat) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(site.sourceDir, page.entry.source);
  const present = yield* fs.exists(file);
  if (!present) {
    return yield* DocumentError.make({
      reason: `SUMMARY.md links ${page.entry.source}, which does not exist`,
    });
  }
  const text = yield* fs.readFileString(file);
  return parseMarkdown(text);
});

const placeOf = Effect.fn("placeOf")(function* placeOf(site: Site, page: Flat) {
  const path = yield* Path.Path;
  return {
    source: page.entry.source,
    here: path.dirname(page.entry.source),
    sourceDir: site.sourceDir,
    bySource: site.bySource,
  } satisfies Place;
});

const docTitleOf = (site: Site, pageTitle: string): string =>
  pipe(
    Option.liftPredicate(site.summary.title, Str.isNonEmpty),
    Option.getOrElse(() => pageTitle),
  );

const pageOf = Effect.fn("pageOf")(function* pageOf(site: Site, page: Flat, index: number) {
  const blocks = yield* readPage(site, page);
  const [pageTitle, body] = splitTitle(blocks, page.entry.title);
  const place = yield* placeOf(site, page);
  const links = yield* resolveLinks(place, body);
  const rendered = renderBody(body, links.resolve);
  const { html } = Page({
    docTitle: docTitleOf(site, pageTitle),
    pageTitle,
    standalone: index !== FIRST,
    groups: site.groups,
    current: page.file,
    trail: page.trail,
    toc: rendered.toc,
    body: rendered.html,
    prev: neighbour(site.pages, index - NEXT),
    next: neighbour(site.pages, index + NEXT),
    style: STYLE,
    script: SCRIPT,
    fonts: FONTS,
  });
  return { file: [page.file, html] as const, assets: links.assets };
});

const readSummary = Effect.fn("readSummary")(function* readSummary(sourceDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const summaryPath = path.join(sourceDir, "SUMMARY.md");
  const present = yield* fs.exists(summaryPath);
  if (!present) {
    return yield* DocumentError.make({ reason: `${summaryPath} does not exist` });
  }
  const text = yield* fs.readFileString(summaryPath);
  return yield* parseSummary(text);
});

const siteOf = Effect.fn("siteOf")(function* siteOf(sourceDir: string) {
  const path = yield* Path.Path;
  const summary = yield* readSummary(sourceDir);
  const pages = flatten(summary);
  const bySource: ReadonlyMap<string, string> = new Map(
    pipe(
      pages,
      Arr.map((page) => [path.normalize(page.entry.source), page.file] as const),
    ),
  );
  const fileOf = (source: string): string => {
    const key = path.normalize(source);
    return Option.getOrElse(Option.fromUndefinedOr(bySource.get(key)), () => "");
  };
  const groups = pipe(
    summary.groups,
    Arr.map((group) => ({ title: group.title, items: navOf(group.entries, fileOf) })),
  );
  return { sourceDir, summary, pages, groups, bySource } satisfies Site;
});

/** @internal */
export const build = Effect.fn("build")(function* build(sourceDir: string) {
  const site = yield* siteOf(sourceDir);
  const built = yield* Effect.forEach(
    site.pages,
    (page, index) => pageOf(site, page, index),
    sequential,
  );
  const assets = new Map(
    pipe(
      built,
      Arr.flatMap((page) => page.assets),
    ),
  );
  return {
    files: pipe(
      built,
      Arr.map((page) => page.file),
    ),
    assets: Arr.fromIterable(assets),
  } satisfies Built;
});
