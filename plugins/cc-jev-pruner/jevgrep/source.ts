import { Array as Arr, Effect, Option, Order, String as Str, pipe } from "effect";
import { extname } from "pathe";

import { goDeclarations, rustDeclarations } from "#jevgrep/declarations.ts";
import type { Declarations } from "#jevgrep/declarations.ts";
import { inspectPython } from "#jevgrep/python-units.ts";
import type { NamedRange } from "#jevgrep/python-units.ts";
import { validPython } from "#jevgrep/python-valid.ts";
import { byteLength, linesOf, offsetAt, lineStart, sourceText } from "#jevgrep/text.ts";
import type { SourceText } from "#jevgrep/text.ts";
import { Parsers } from "#jevgrep/tree.ts";
import type { Language, Node } from "#jevgrep/tree.ts";
import type { Mode, Range, Snapshot } from "#jevgrep/types.ts";
import { TypeScriptParser } from "#jevgrep/typescript-parser.ts";
import { textUnits, wholeRange } from "#jevgrep/units.ts";
import type { SourceUnit } from "#jevgrep/units.ts";

/** @hime5 cc-jev-pruner.jevgrep-source.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-source.max-parse-bytes */
export const MAX_PARSE_BYTES = 1_000_000;
/** @hime5 cc-jev-pruner.jevgrep-source.default-unit-bytes */
export const DEFAULT_UNIT_BYTES = 24_000;

/** @hime5 cc-jev-pruner.jevgrep-source.fallback */
export type Fallback = "unsupported" | "syntax" | "size";

/** @hime5 cc-jev-pruner.jevgrep-source.inspection */
export interface Inspection {
  readonly units: readonly SourceUnit[];
  readonly comments: readonly Range[];
  readonly mode: Mode;
  readonly fallback: Option.Option<Fallback>;
}

/** @hime5 cc-jev-pruner.jevgrep-source.bounds */
export interface Bounds {
  readonly maxUnitBytes: number;
  readonly maxParseBytes: number;
}

export const DEFAULT_BOUNDS: Bounds = {
  maxUnitBytes: DEFAULT_UNIT_BYTES,
  maxParseBytes: MAX_PARSE_BYTES,
};

/** @hime5 cc-jev-pruner.jevgrep-source.python-extensions */
const PYTHON_EXTENSIONS: ReadonlySet<string> = new Set([".py", ".pyi"]);
/** @hime5 cc-jev-pruner.jevgrep-source.script-extensions */
const SCRIPT_EXTENSIONS: ReadonlySet<string> = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".mts",
  ".cjs",
  ".cts",
]);
/** @hime5 cc-jev-pruner.jevgrep-source.native-extensions */
const NATIVE_EXTENSIONS: ReadonlySet<string> = new Set([".go", ".rs"]);

export const isPython = (path: string): boolean => PYTHON_EXTENSIONS.has(extname(path));

const isScript = (path: string): boolean => SCRIPT_EXTENSIONS.has(extname(path));

const pythonComments = (snapshot: Snapshot): readonly Range[] => {
  if (!isPython(snapshot.path)) {
    return [];
  }
  return pipe(
    linesOf(snapshot.source),
    Arr.flatMap((line, index) => {
      if (!Str.startsWith("#")(Str.trimStart(line))) {
        return [];
      }
      return [{ startLine: index + ONE, endLine: index + ONE }];
    }),
  );
};

const wholeText = (text: SourceText, maxBytes: number): readonly SourceUnit[] => {
  if (Str.isEmpty(text.source)) {
    return [];
  }
  return textUnits(text, wholeRange(text), { name: "source", maxBytes, partial: true });
};

const fallbackOf = (snapshot: Snapshot, bounds: Bounds, reason: Fallback): Inspection => ({
  mode: "text",
  fallback: Option.some(reason),
  comments: pythonComments(snapshot),
  units: wholeText(sourceText(snapshot.source), bounds.maxUnitBytes),
});

const unitOf = (text: SourceText, unit: NamedRange, maxBytes: number): readonly SourceUnit[] => {
  const start = Math.min(text.bytes.length, lineStart(text, unit.startLine));
  const end = Math.min(text.bytes.length, offsetAt(text, unit.endLine));
  const range = { startLine: unit.startLine, endLine: unit.endLine };
  if (end - start <= maxBytes) {
    return [
      {
        id: `${unit.name}:${String(start)}:${String(end)}`,
        name: unit.name,
        range,
        bytes: { start, end },
        partial: false,
        ownerHeaders: unit.ownerHeaders,
      },
    ];
  }
  return pipe(
    textUnits(text, range, { name: unit.name, maxBytes, partial: true }),
    Arr.map((part) => ({ ...part, ownerHeaders: unit.ownerHeaders })),
  );
};

/** @hime5 cc-jev-pruner.jevgrep-source.parsed */
type Parsed = Declarations & { readonly mode: Mode };

const byStart: Order.Order<Range> = Order.mapInput(Order.Number, (range: Range) => range.startLine);

const parsedInspection = (snapshot: Snapshot, bounds: Bounds, parsed: Parsed): Inspection => {
  const text = sourceText(snapshot.source);
  const comments = pipe(
    parsed.comments,
    Arr.dedupeWith(
      (left, right) => left.startLine === right.startLine && left.endLine === right.endLine,
    ),
    Arr.sortBy(byStart),
  );
  if (!Arr.isReadonlyArrayNonEmpty(parsed.units)) {
    return {
      mode: parsed.mode,
      fallback: Option.none(),
      comments,
      units: wholeText(text, bounds.maxUnitBytes),
    };
  }
  return {
    mode: parsed.mode,
    fallback: Option.none(),
    comments,
    units: pipe(
      parsed.units,
      Arr.flatMap((unit) => unitOf(text, unit, bounds.maxUnitBytes)),
    ),
  };
};

export const parsePython = <Value>(
  source: string,
  read: (root: Node) => Option.Option<Value>,
): Effect.Effect<Option.Option<Value>, never, Parsers> =>
  Effect.gen(function* parsedPython() {
    if (/\r(?!\n)/u.test(source)) {
      return Option.none();
    }
    const parsers = yield* Parsers;
    return yield* parsers.parse("python", source, (root: Node, language: Language) =>
      pipe(
        Option.some(root),
        Option.filter((node) => validPython(node, language)),
        Option.flatMap(read),
      ),
    );
  });

const declarationsOf = Effect.fn("declarationsOf")(function* declarationsOf(snapshot: Snapshot) {
  const parsers = yield* Parsers;
  const { path, source } = snapshot;
  if (isPython(path)) {
    const units = yield* parsePython(source, (root) => Option.some(inspectPython(root)));
    return pipe(
      units,
      Option.map((found): Parsed => ({
        mode: "python",
        units: found,
        comments: pythonComments(snapshot),
      })),
    );
  }
  if (Str.endsWith(".go")(path)) {
    const found = yield* parsers.parse("go", source, (root) => Option.some(goDeclarations(root)));
    return pipe(
      found,
      Option.map((value): Parsed => ({ mode: "go", ...value })),
    );
  }
  const found = yield* parsers.parse("rust", source, (root) => Option.some(rustDeclarations(root)));
  return pipe(
    found,
    Option.map((value): Parsed => ({ mode: "rust", ...value })),
  );
});

const scriptInspection = Effect.fn("scriptInspection")(function* scriptInspection(
  snapshot: Snapshot,
  bounds: Bounds,
) {
  const parser = yield* TypeScriptParser;
  const parsed = yield* parser.inspect(snapshot.source, snapshot.path);
  if (parsed.syntax) {
    return { ...fallbackOf(snapshot, bounds, "syntax"), comments: parsed.comments };
  }
  return parsedInspection(snapshot, bounds, { mode: "typescript", ...parsed });
});

export const inspect = Effect.fn("inspect")(function* inspect(snapshot: Snapshot, bounds: Bounds) {
  const { path } = snapshot;
  if (byteLength(snapshot.source) > bounds.maxParseBytes) {
    return fallbackOf(snapshot, bounds, "size");
  }
  if (isScript(path)) {
    return yield* scriptInspection(snapshot, bounds);
  }
  if (!isPython(path) && !NATIVE_EXTENSIONS.has(extname(path))) {
    return fallbackOf(snapshot, bounds, "unsupported");
  }
  const parsed = yield* declarationsOf(snapshot);
  return Option.match(parsed, {
    onNone: () => fallbackOf(snapshot, bounds, "syntax"),
    onSome: (value) => parsedInspection(snapshot, bounds, value),
  });
});
