import { Array as Arr, Effect, Option, Order, Record as Rec, String as Str, pipe } from "effect";

import { jsonText, choose } from "#hooks/index.ts";
import type { DirectoryEntry } from "#jevgrep/filesystem.ts";
import { baseName, extensionOf, joined } from "#jevgrep/paths.ts";
import type { ContentSample, DirectoryPreview, NavigationItem } from "#jevgrep/requests.ts";
import { issue, snapshotAt } from "#jevgrep/retrieval-state.ts";
import type { Retrieval } from "#jevgrep/retrieval-state.ts";
import { MAX_PARSE_BYTES } from "#jevgrep/source.ts";
import { byteLength } from "#jevgrep/text.ts";

/** @hime5 cc-jev-pruner.jevgrep-directory-preview.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.thirds */
const THIRDS = 3;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.half */
const HALF = 2;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.max-entries */
const MAX_ENTRIES = 64;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.max-entry-bytes */
const MAX_ENTRY_BYTES = 4096;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.sample-total */
const SAMPLE_TOTAL = 16_000;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.min-sample */
const MIN_SAMPLE = 80;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.preview-bytes */
const PREVIEW_BYTES = 28_000;
/** @hime5 cc-jev-pruner.jevgrep-directory-preview.shrink */
const SHRINK = 0.8;

/** @hime5 cc-jev-pruner.jevgrep-directory-preview.child */
interface Child {
  readonly name: string;
  readonly kind: string;
}

const childOf = (entry: DirectoryEntry): Child => ({
  name: baseName(entry.path),
  kind: choose(entry.directory, "directory", "file"),
});

const fitting = (entries: readonly DirectoryEntry[]): readonly Child[] => {
  const children: Child[] = [];
  let bytes = NONE;
  for (const entry of entries) {
    const child = childOf(entry);
    const size = byteLength(jsonText(child));
    if (children.length >= MAX_ENTRIES || bytes + size > MAX_ENTRY_BYTES) {
      break;
    }
    children.push(child);
    bytes += size;
  }
  return children;
};

const extensionKey = (child: Child): string =>
  choose(Str.isEmpty(extensionOf(child.name)), "[no extension]", extensionOf(child.name));

const extensionCounts = (children: readonly Child[]): Readonly<Record<string, number>> =>
  pipe(
    children,
    Arr.filter((child) => child.kind === "file"),
    Arr.groupBy(extensionKey),
    Rec.map((group) => group.length),
  );

const byName = Order.mapInput(Order.String, (child: Child) => child.name);

export const previewDirectory = Effect.fn("previewDirectory")(function* previewDirectory(
  retrieval: Retrieval,
  path: string,
) {
  const page = yield* retrieval.reader.listDirectory(path);
  yield* Effect.forEach(page.issues, (kind) => issue(retrieval, kind), {
    concurrency: 1,
    discard: true,
  });
  if (Arr.isReadonlyArrayNonEmpty(page.issues)) {
    return Option.none<DirectoryPreview>();
  }
  const children = fitting(page.entries);
  const directories = pipe(
    children,
    Arr.filter((child) => child.kind === "directory"),
  ).length;
  return Option.some({
    entries: Arr.sortBy(byName)(children),
    truncated: children.length < page.entries.length,
    sampledFiles: children.length - directories,
    sampledDirectories: directories,
    sampledExtensions: extensionCounts(children),
    contentSamples: [],
  } satisfies DirectoryPreview);
});

const sampleOf = (name: string, source: string, perFile: number): ContentSample => {
  if (source.length <= perFile) {
    return { name, source, truncated: false };
  }
  const part = Math.floor(perFile / THIRDS);
  const starts = [
    NONE,
    Math.max(NONE, Math.floor(source.length / HALF) - Math.floor(part / HALF)),
    Math.max(NONE, source.length - part),
  ];
  const pieces = pipe(
    starts,
    Arr.map(
      (start) => `[character offset ${String(start)}]\n${Str.slice(start, start + part)(source)}`,
    ),
  );
  return { name, source: Arr.join(pieces, "\n...\n"), truncated: true };
};

const shorter = (sample: ContentSample): ContentSample => {
  const length = Math.max(MIN_SAMPLE, Math.floor(sample.source.length * SHRINK));
  return { name: sample.name, source: Str.slice(NONE, length)(sample.source), truncated: true };
};

const shrunk = (preview: DirectoryPreview): DirectoryPreview => {
  let samples = preview.contentSamples;
  const tooLarge = (): boolean =>
    byteLength(jsonText({ ...preview, contentSamples: samples })) > PREVIEW_BYTES &&
    pipe(
      samples,
      Arr.some((sample) => sample.source.length > MIN_SAMPLE),
    );
  while (tooLarge()) {
    samples = pipe(samples, Arr.map(shorter));
  }
  return { ...preview, contentSamples: samples };
};

export const withDirectoryContent = Effect.fn("withDirectoryContent")(
  function* withDirectoryContent(
    retrieval: Retrieval,
    item: NavigationItem,
    preview: DirectoryPreview,
  ) {
    const files = pipe(
      preview.entries,
      Arr.filter((child) => child.kind === "file"),
    );
    const perFile = Math.max(MIN_SAMPLE, Math.floor(SAMPLE_TOTAL / Math.max(ONE, files.length)));
    const samples = yield* Effect.forEach(
      files,
      (child) =>
        snapshotAt(retrieval, joined(item.path, child.name)).pipe(
          Effect.map((found) =>
            pipe(
              found,
              Option.filter((snapshot) => byteLength(snapshot.source) <= MAX_PARSE_BYTES),
              Option.map((snapshot) => sampleOf(child.name, snapshot.source, perFile)),
            ),
          ),
        ),
      { concurrency: 1 },
    );
    const contentSamples = Arr.getSomes(samples);
    return {
      ...item,
      childPreview: Option.some(shrunk({ ...preview, contentSamples })),
    } satisfies NavigationItem;
  },
);
