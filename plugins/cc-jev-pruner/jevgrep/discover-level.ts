import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Order,
  Record as Rec,
  Ref,
  pipe,
} from "effect";

import { choose } from "#hooks/index.ts";
import { previewDirectory, withDirectoryContent } from "#jevgrep/directory-preview.ts";
import { previewFile } from "#jevgrep/file-preview.ts";
import type { DirectoryEntry } from "#jevgrep/filesystem.ts";
import type { NavigationItem, RelationAnchor } from "#jevgrep/requests.ts";
import { issue, progressOf, snapshotAt, updated } from "#jevgrep/retrieval-state.ts";
import type { Retrieval } from "#jevgrep/retrieval-state.ts";
import { MAX_PARSE_BYTES } from "#jevgrep/source.ts";

/** @hime5 cc-jev-pruner.jevgrep-discover-level.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-discover-level.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-discover-level.max-entries */
export const MAX_ENTRIES = 100_000;

/** @hime5 cc-jev-pruner.jevgrep-discover-level.place */
interface Place {
  readonly path: string;
  readonly depth: number;
}

/** @hime5 cc-jev-pruner.jevgrep-discover-level.level */
export interface Level {
  readonly retrieval: Retrieval;
  readonly anchor: Option.Option<RelationAnchor>;
}

const byPath = Order.mapInput(Order.String, (entry: DirectoryEntry) => entry.path);

const fileItem = Effect.fn("fileItem")(function* fileItem(level: Level, path: string) {
  const { retrieval } = level;
  const found = yield* snapshotAt(retrieval, path);
  if (Option.isNone(found)) {
    return Option.none<NavigationItem>();
  }
  const filePreview = yield* previewFile(retrieval.query, found.value);
  yield* updated(retrieval, (progress) => ({
    ...progress,
    previews: { ...progress.previews, [path]: filePreview },
  }));
  if (filePreview.sizeBytes > MAX_PARSE_BYTES) {
    yield* issue(retrieval, "resource_limit");
  }
  return Option.some<NavigationItem>({
    path,
    kind: "file",
    sourceRange: Option.none(),
    filePreview: Option.some(filePreview),
    childPreview: Option.none(),
  });
});

const directoryItem = Effect.fn("directoryItem")(function* directoryItem(
  level: Level,
  path: string,
) {
  const found = yield* previewDirectory(level.retrieval, path);
  return yield* Option.match(found, {
    onNone: () => Effect.succeed(Option.none<NavigationItem>()),
    onSome: (preview) => {
      const item: NavigationItem = {
        path,
        kind: "directory",
        sourceRange: Option.none(),
        filePreview: Option.none(),
        childPreview: Option.some(preview),
      };
      return choose(
        Option.isNone(level.anchor),
        Effect.succeed(item),
        withDirectoryContent(level.retrieval, item, preview),
      ).pipe(Effect.asSome);
    },
  });
});

const counted = Effect.fn("counted")(function* counted(retrieval: Retrieval, entries: number) {
  const progress = yield* progressOf(retrieval);
  const allowed = Num.clamp(entries, {
    minimum: NONE,
    maximum: Num.max(NONE, MAX_ENTRIES - progress.entriesSeen),
  });
  yield* updated(retrieval, (current) => ({
    ...current,
    entriesSeen: current.entriesSeen + allowed,
  }));
  if (allowed < entries) {
    yield* issue(retrieval, "resource_limit");
  }
  return allowed;
});

/** @hime5 cc-jev-pruner.jevgrep-discover-level.listed */
interface Listed {
  readonly items: readonly NavigationItem[];
  readonly deeper: readonly Place[];
}

const listed = Effect.fn("listed")(function* listed(level: Level, place: Place) {
  const { retrieval } = level;
  const page = yield* retrieval.reader.listDirectory(place.path);
  yield* Effect.forEach(page.issues, (kind) => issue(retrieval, kind), {
    concurrency: 1,
    discard: true,
  });
  const allowed = yield* counted(retrieval, page.entries.length);
  const entries = pipe(page.entries, Arr.sortBy(byPath), Arr.take(allowed));
  const nested = place.depth === NONE;
  const items = yield* Effect.forEach(
    pipe(
      entries,
      Arr.filter((entry) => !entry.directory || !nested),
    ),
    (entry) =>
      choose(entry.directory, directoryItem(level, entry.path), fileItem(level, entry.path)),
    { concurrency: 1 },
  );
  return {
    items: Arr.getSomes(items),
    deeper: pipe(
      entries,
      Arr.filter((entry) => entry.directory && nested),
      Arr.map((entry) => ({ path: entry.path, depth: place.depth + ONE })),
    ),
  } satisfies Listed;
});

const visit = Effect.fn("visit")(function* visit(retrieval: Retrieval, path: string) {
  return yield* Ref.modify(retrieval.progress, (progress) => {
    if (Rec.has(progress.visited, path)) {
      return [false, progress] as const;
    }
    return [
      true,
      { ...progress, visited: { ...progress.visited, [path]: true as const } },
    ] as const;
  });
});

export const levelItems = Effect.fn("levelItems")(function* levelItems(
  level: Level,
  seeds: readonly string[],
) {
  let places: readonly Place[] = pipe(
    seeds,
    Arr.map((path) => ({ path, depth: NONE })),
  );
  const items: NavigationItem[] = [];
  while (Arr.isReadonlyArrayNonEmpty(places) && !(yield* progressOf(level.retrieval)).stopped) {
    const [place, ...rest] = places;
    places = rest;
    if (yield* visit(level.retrieval, place.path)) {
      const found = yield* listed(level, place);
      items.push(...found.items);
      places = [...places, ...found.deeper];
    }
  }
  return items;
});
