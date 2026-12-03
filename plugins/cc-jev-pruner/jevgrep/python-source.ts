import { Effect, Option } from "effect";

import { pythonCalls } from "#/jevgrep/python-calls.ts";
import type { Call } from "#/jevgrep/python-calls.ts";
import { previewMatches, queryTokens } from "#/jevgrep/python-matches.ts";
import { pythonPreview } from "#/jevgrep/python-sample.ts";
import type { PythonPreview } from "#/jevgrep/python-sample.ts";
import { neighborhood } from "#/jevgrep/python-units.ts";
import { MAX_PARSE_BYTES, isPython, parsePython } from "#/jevgrep/source.ts";
import { byteLength } from "#/jevgrep/text.ts";
import type { Parsers } from "#/jevgrep/tree.ts";
import type { Range, Snapshot } from "#/jevgrep/types.ts";

const parseable = (snapshot: Snapshot): boolean =>
  isPython(snapshot.path) && byteLength(snapshot.source) <= MAX_PARSE_BYTES;

export const neighborhoodOf = (
  snapshot: Snapshot,
  ranges: readonly Range[],
): Effect.Effect<readonly Range[], never, Parsers> => {
  if (!parseable(snapshot)) {
    return Effect.succeed([]);
  }
  return parsePython(snapshot.source, (root) => Option.some(neighborhood(root, ranges))).pipe(
    Effect.map(Option.getOrElse((): readonly Range[] => [])),
  );
};

export const callsOf = (
  snapshot: Snapshot,
  ranges: readonly Range[],
): Effect.Effect<readonly Call[], never, Parsers> => {
  if (!parseable(snapshot)) {
    return Effect.succeed([]);
  }
  return parsePython(snapshot.source, (root) =>
    Option.some(pythonCalls(root, snapshot.source, ranges)),
  ).pipe(Effect.map(Option.getOrElse((): readonly Call[] => [])));
};

export const sampledPreview = (
  snapshot: Snapshot,
  query: string,
  budget: number,
): Effect.Effect<PythonPreview, never, Parsers> => {
  const tokens = queryTokens(query);
  return parsePython(snapshot.source, (root) => Option.some(previewMatches(root, tokens))).pipe(
    Effect.map((matches) =>
      pythonPreview(
        snapshot.source,
        budget,
        Option.getOrElse(matches, () => []),
      ),
    ),
  );
};
