import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import { MAX_ENTRIES, levelItems } from "#jevgrep/discover-level.ts";
import { WEAK_SCORE_CEILING } from "#jevgrep/probe.ts";
import type { FilePreview, NavigationItem, RelationAnchor } from "#jevgrep/requests.ts";
import { issue, progressOf, snapshotAt, updated } from "#jevgrep/retrieval-state.ts";
import type { Progress, Retrieval } from "#jevgrep/retrieval-state.ts";
import { MIN_POSITIVE_SCORES, RELEVANCE_BOUNDARY, fitsAlone, score } from "#jevgrep/scoring.ts";
import type { ScoredItem } from "#jevgrep/scoring.ts";
import { MAX_PARSE_BYTES } from "#jevgrep/source.ts";
import { byteLength, sourceText } from "#jevgrep/text.ts";
import type { Snapshot } from "#jevgrep/types.ts";
import { sourceOfUnit, splitSource } from "#jevgrep/units.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-discover.chunk-bytes */
const CHUNK_BYTES = 12_000;

/** @hime5 cc-jev-pruner.jevgrep-discover.admissions */
export interface Admissions {
  readonly admitted: readonly ScoredItem[];
  readonly suppressWeak: boolean;
}

export const navigationAdmissions = (
  classified: readonly ScoredItem[],
  strongSeen: boolean,
): Admissions => {
  const weak = pipe(
    classified,
    Arr.filter((entry) => entry.score > RELEVANCE_BOUNDARY && entry.score < WEAK_SCORE_CEILING),
  );
  const suppressWeak = !strongSeen && weak.length >= MIN_POSITIVE_SCORES;
  return {
    admitted: pipe(
      classified,
      Arr.filter(
        (entry) =>
          entry.score >= WEAK_SCORE_CEILING || (!suppressWeak && entry.score > RELEVANCE_BOUNDARY),
      ),
    ),
    suppressWeak,
  };
};

/** @hime5 cc-jev-pruner.jevgrep-discover.pass */
export interface Pass {
  readonly retrieval: Retrieval;
  readonly anchor: Option.Option<RelationAnchor>;
}

const tooLarge = (pass: Pass, item: NavigationItem): boolean =>
  pipe(
    item.filePreview,
    Option.exists((preview) => preview.sizeBytes <= MAX_PARSE_BYTES),
  ) && !fitsAlone(pass, item);

const chunkPreview = (preview: FilePreview, text: string): FilePreview => ({
  ...preview,
  text,
  previewBytes: byteLength(text),
  truncated: true,
  range: "sampled source ranges",
  declarations: [],
  declarationIndexTruncated: false,
});

const chunkItems = (item: NavigationItem, snapshot: Snapshot): readonly NavigationItem[] => {
  const text = sourceText(snapshot.source);
  return pipe(
    splitSource(snapshot, CHUNK_BYTES),
    Arr.map((unit: SourceUnit): NavigationItem => ({
      ...item,
      sourceRange: Option.some(unit.range),
      filePreview: pipe(
        item.filePreview,
        Option.map((preview) => chunkPreview(preview, sourceOfUnit(text, unit))),
      ),
    })),
  );
};

const chunksOf = Effect.fn("chunksOf")(function* chunksOf(pass: Pass, item: NavigationItem) {
  const found = yield* snapshotAt(pass.retrieval, item.path);
  return pipe(
    Option.toArray(found),
    Arr.flatMap((snapshot) => chunkItems(item, snapshot)),
  );
});

const classify = Effect.fn("classify")(function* classify(
  pass: Pass,
  items: readonly NavigationItem[],
) {
  const expand = pipe(
    items,
    Arr.filter((item) => tooLarge(pass, item)),
  );
  const direct = pipe(
    items,
    Arr.filter((item) => !tooLarge(pass, item)),
  );
  const scored = yield* score(pass.retrieval, direct, pass.anchor);
  const chunks = yield* Effect.forEach(expand, (item) => chunksOf(pass, item), { concurrency: 1 });
  const chunkScores = yield* score(pass.retrieval, Arr.flatten(chunks), pass.anchor);
  return [...scored, ...chunkScores];
});

const recorded =
  (pass: Pass, classified: readonly ScoredItem[], admissions: Admissions) =>
  (progress: Progress): Progress => {
    const files = pipe(
      admissions.admitted,
      Arr.filter((entry) => entry.item.kind === "file"),
    );
    const candidates = Arr.reduce(files, progress.candidates, (current, entry) => {
      const prior = Rec.get(current, entry.item.path);
      const hash = Rec.get(progress.snapshots, entry.item.path);
      if (Option.isNone(hash) || Option.exists(prior, (found) => found.score >= entry.score)) {
        return current;
      }
      return {
        ...current,
        [entry.item.path]: {
          path: entry.item.path,
          contentHash: hash.value.contentHash,
          score: entry.score,
        },
      };
    });
    const pruned = pipe(
      classified,
      Arr.filter(
        (entry) =>
          Option.isNone(pass.anchor) &&
          entry.item.kind === "directory" &&
          (entry.score <= RELEVANCE_BOUNDARY ||
            (admissions.suppressWeak && entry.score < WEAK_SCORE_CEILING)),
      ),
      Arr.map((entry) => [entry.item.path, entry.item] as const),
      Rec.fromEntries,
    );
    return { ...progress, candidates, pruned: { ...progress.pruned, ...pruned } };
  };

const nextLevel = Effect.fn("nextLevel")(function* nextLevel(pass: Pass, seeds: readonly string[]) {
  const items = yield* levelItems(pass, seeds);
  const classified = yield* classify(pass, items);
  const progress = yield* progressOf(pass.retrieval);
  const admissions = navigationAdmissions(classified, progress.strongSeen);
  yield* updated(pass.retrieval, recorded(pass, classified, admissions));
  return pipe(
    admissions.admitted,
    Arr.filter((entry) => entry.item.kind === "directory"),
    Arr.map((entry) => entry.item.path),
  );
});

const exhausted = (progress: Progress): boolean =>
  progress.stopped || progress.entriesSeen >= MAX_ENTRIES;

export const discover = Effect.fn("discover")(function* discover(
  pass: Pass,
  seeds: readonly string[],
) {
  let directories = seeds;
  let progress = yield* progressOf(pass.retrieval);
  while (Arr.isReadonlyArrayNonEmpty(directories) && !exhausted(progress)) {
    directories = yield* nextLevel(pass, directories);
    progress = yield* progressOf(pass.retrieval);
  }
  if (Arr.isReadonlyArrayNonEmpty(directories)) {
    yield* issue(pass.retrieval, "resource_limit");
  }
});
