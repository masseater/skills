import { Array as Arr, Effect, pipe } from "effect";
import { extname } from "pathe";

import { jsonText } from "#hooks/index.ts";
import { extensionOf } from "#jevgrep/paths.ts";
import { sampledPreview } from "#jevgrep/python-source.ts";
import type { Declaration, FilePreview } from "#jevgrep/requests.ts";
import { MAX_PARSE_BYTES, inspect, isPython } from "#jevgrep/source.ts";
import { backToCharacter, byteLength, bytesOf, decoded } from "#jevgrep/text.ts";
import type { Snapshot } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-file-preview.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-file-preview.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-file-preview.min-unit-bytes */
const MIN_UNIT_BYTES = 4;
/** @hime5 cc-jev-pruner.jevgrep-file-preview.opening-bytes */
const OPENING_BYTES = 16_384;
/** @hime5 cc-jev-pruner.jevgrep-file-preview.text-json-bytes */
const TEXT_JSON_BYTES = 24_000;
/** @hime5 cc-jev-pruner.jevgrep-file-preview.preview-json-bytes */
const PREVIEW_JSON_BYTES = 32_000;
/** @hime5 cc-jev-pruner.jevgrep-file-preview.shrink */
const SHRINK = 0.75;

const cutBytes = (bytes: Uint8Array, at: number): string => {
  const end = backToCharacter(bytes, { at: Math.min(at, bytes.length), floor: NONE });
  return decoded(bytes.subarray(NONE, end));
};

const openingText = (bytes: Uint8Array): string => {
  let text = cutBytes(bytes, OPENING_BYTES);
  while (byteLength(jsonText(text)) > TEXT_JSON_BYTES) {
    const current = bytesOf(text);
    text = cutBytes(current, Math.floor(current.length * SHRINK));
  }
  return text;
};

const openingPreview = (snapshot: Snapshot): FilePreview => {
  const bytes = bytesOf(snapshot.source);
  const text = openingText(bytes);
  return {
    sizeBytes: bytes.length,
    extension: extensionOf(snapshot.path),
    text,
    previewBytes: byteLength(text),
    truncated: byteLength(text) < bytes.length,
    range: "opening bytes",
    declarations: [],
    declarationIndexTruncated: false,
  };
};

const sampled = Effect.fn("sampled")(function* sampled(
  query: string,
  snapshot: Snapshot,
  preview: FilePreview,
) {
  if (!preview.truncated || !isPython(snapshot.path) || preview.sizeBytes > MAX_PARSE_BYTES) {
    return preview;
  }
  const sample = yield* sampledPreview(snapshot, query, OPENING_BYTES);
  const fits =
    sample.truncated &&
    sample.text !== "" &&
    byteLength(sample.text) <= OPENING_BYTES &&
    byteLength(jsonText(sample.text)) <= TEXT_JSON_BYTES;
  if (!fits) {
    return preview;
  }
  return {
    ...preview,
    text: sample.text,
    previewBytes: sample.previewBytes,
    range: "sampled source ranges",
  };
});

const withinBudget = (preview: FilePreview, declarations: readonly Declaration[]): FilePreview => {
  let kept = declarations;
  while (
    Arr.isReadonlyArrayNonEmpty(kept) &&
    byteLength(jsonText({ ...preview, declarations: kept })) > PREVIEW_JSON_BYTES
  ) {
    kept = Arr.dropRight(kept, ONE);
  }
  return {
    ...preview,
    declarations: kept,
    declarationIndexTruncated: kept.length < declarations.length,
  };
};

/** @hime5 cc-jev-pruner.jevgrep-file-preview.parseable-extensions */
const PARSEABLE_EXTENSIONS: ReadonlySet<string> = new Set([
  ".py",
  ".pyi",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".mts",
  ".cjs",
  ".cts",
  ".go",
  ".rs",
]);

const indexed = Effect.fn("indexed")(function* indexed(snapshot: Snapshot, preview: FilePreview) {
  const parseable = PARSEABLE_EXTENSIONS.has(extname(snapshot.path));
  if (!preview.truncated || !parseable || preview.sizeBytes > MAX_PARSE_BYTES) {
    return preview;
  }
  const inspection = yield* inspect(snapshot, {
    maxUnitBytes: Math.max(MIN_UNIT_BYTES, preview.sizeBytes),
    maxParseBytes: MAX_PARSE_BYTES,
  });
  const declarations = pipe(
    inspection.units,
    Arr.filter((unit) => !unit.partial),
    Arr.map((unit) => ({
      name: unit.name,
      startLine: unit.range.startLine,
      endLine: unit.range.endLine,
    })),
  );
  return withinBudget(preview, declarations);
});

export const previewFile = Effect.fn("previewFile")(function* previewFile(
  query: string,
  snapshot: Snapshot,
) {
  const preview = yield* sampled(query, snapshot, openingPreview(snapshot));
  return yield* indexed(snapshot, preview);
});
