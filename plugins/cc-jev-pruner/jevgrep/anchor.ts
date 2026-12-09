import { Array as Arr, Effect, Option, Record as Rec, String as Str, pipe } from "effect";

import { jsonText } from "#hooks/index.ts";
import { withDirectoryContent } from "#jevgrep/directory-preview.ts";
import { discover, navigationAdmissions } from "#jevgrep/discover.ts";
import { sortedCandidates } from "#jevgrep/probe.ts";
import type { Scored } from "#jevgrep/probe.ts";
import type { RelationAnchor } from "#jevgrep/requests.ts";
import { progressOf, snapshotAt } from "#jevgrep/retrieval-state.ts";
import type { Retrieval } from "#jevgrep/retrieval-state.ts";
import { RELEVANCE_BOUNDARY, score } from "#jevgrep/scoring.ts";
import { inspect } from "#jevgrep/source.ts";
import { byteLength } from "#jevgrep/text.ts";

/** @hime5 cc-jev-pruner.jevgrep-anchor.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-anchor.min-unit-bytes */
const MIN_UNIT_BYTES = 4;
/** @hime5 cc-jev-pruner.jevgrep-anchor.max-classes-bytes */
const MAX_CLASSES_BYTES = 4000;

const classesIn = Effect.fn("classesIn")(function* classesIn(
  retrieval: Retrieval,
  candidate: Scored,
) {
  const found = yield* snapshotAt(retrieval, candidate.path);
  if (Option.isNone(found)) {
    return [];
  }
  const size = byteLength(found.value.source);
  const inspection = yield* inspect(found.value, {
    maxParseBytes: Math.max(ONE, size),
    maxUnitBytes: Math.max(MIN_UNIT_BYTES, size),
  });
  return pipe(
    inspection.units,
    Arr.filter((unit) => Str.endsWith(".context")(unit.name)),
    Arr.flatMap((unit) => Arr.take(Str.split(".")(unit.name), ONE)),
    Arr.dedupe,
  );
});

const anchorFor = Effect.fn("anchorFor")(function* anchorFor(
  retrieval: Retrieval,
  candidate: Scored,
) {
  const classes = yield* classesIn(retrieval, candidate);
  return pipe(
    Option.some({ path: candidate.path, classes }),
    Option.filter(
      (anchor: RelationAnchor) =>
        Arr.isReadonlyArrayNonEmpty(anchor.classes) &&
        byteLength(jsonText(anchor.classes)) < MAX_CLASSES_BYTES,
    ),
  );
});

export const findAnchor = Effect.fn("findAnchor")(function* findAnchor(retrieval: Retrieval) {
  const progress = yield* progressOf(retrieval);
  const relevant = pipe(
    sortedCandidates(progress.candidates),
    Arr.takeWhile((candidate) => candidate.score > RELEVANCE_BOUNDARY),
  );
  for (const candidate of relevant) {
    const anchor = yield* anchorFor(retrieval, candidate);
    if (Option.isSome(anchor) || (yield* progressOf(retrieval)).stopped) {
      return anchor;
    }
  }
  return Option.none<RelationAnchor>();
});

export const anchorPass = Effect.fn("anchorPass")(function* anchorPass(
  retrieval: Retrieval,
  anchor: RelationAnchor,
) {
  const progress = yield* progressOf(retrieval);
  const items = yield* Effect.forEach(
    Rec.values(progress.pruned),
    (item) =>
      Option.match(item.childPreview, {
        onNone: () => Effect.succeed(item),
        onSome: (preview) => withDirectoryContent(retrieval, item, preview),
      }),
    { concurrency: 1 },
  );
  const scored = yield* score(retrieval, items, Option.some(anchor));
  const seeds = pipe(
    navigationAdmissions(scored, (yield* progressOf(retrieval)).strongSeen).admitted,
    Arr.map((entry) => entry.item.path),
  );
  yield* discover({ retrieval, anchor: Option.some(anchor) }, seeds);
});

export const explore = Effect.fn("explore")(function* explore(retrieval: Retrieval) {
  yield* discover({ retrieval, anchor: Option.none() }, [""]);
  const anchor = yield* findAnchor(retrieval);
  const progress = yield* progressOf(retrieval);
  if (Option.isSome(anchor) && !progress.stopped) {
    yield* anchorPass(retrieval, anchor.value);
  }
});
