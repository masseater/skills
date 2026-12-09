import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";

import { jsonText, choose, onlyIf, foldLeft } from "#hooks/index.ts";
import { byteLength, linesOf } from "#jevgrep/text.ts";
import type { Excerpt, FileEvidence, RetrievalResult, Tally } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-render.navigation-byte-budget */
export const NAVIGATION_BYTE_BUDGET = 8_000_000;
/** @hime5 cc-jev-pruner.jevgrep-render.max-output-bytes */
const MAX_OUTPUT_BYTES = 256_000;
/** @hime5 cc-jev-pruner.jevgrep-render.fence */
const FENCE = 3;
/** @hime5 cc-jev-pruner.jevgrep-render.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-render.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-render.hex */
const HEX = 16;
/** @hime5 cc-jev-pruner.jevgrep-render.hex-width */
const HEX_WIDTH = 4;
/** @hime5 cc-jev-pruner.jevgrep-render.delete */
const DELETE = 127;
/** @hime5 cc-jev-pruner.jevgrep-render.c1-end */
const C1_END = 159;
/** @hime5 cc-jev-pruner.jevgrep-render.line-separator */
const LINE_SEPARATOR = 8232;
/** @hime5 cc-jev-pruner.jevgrep-render.override-end */
const OVERRIDE_END = 8238;
/** @hime5 cc-jev-pruner.jevgrep-render.isolate */
const ISOLATE = 8294;
/** @hime5 cc-jev-pruner.jevgrep-render.isolate-end */
const ISOLATE_END = 8297;
/** @hime5 cc-jev-pruner.jevgrep-render.unsafe-ranges */
const UNSAFE_RANGES: readonly (readonly [number, number])[] = [
  [DELETE, C1_END],
  [LINE_SEPARATOR, OVERRIDE_END],
  [ISOLATE, ISOLATE_END],
];

const isUnsafe = (code: number): boolean =>
  pipe(
    UNSAFE_RANGES,
    Arr.some(([low, high]) => Num.between(code, { minimum: low, maximum: high })),
  );

const escaped = (character: string): string => {
  const code = Option.getOrElse(Str.codePointAt(NONE)(character), () => NONE);
  if (!isUnsafe(code)) {
    return character;
  }
  return `\\u${Str.padStart(HEX_WIDTH, "0")(code.toString(HEX))}`;
};

export const quote = (value: string): string =>
  pipe(Arr.fromIterable(jsonText(value)), Arr.map(escaped), Arr.join(""));

const excerptsOf = (file: FileEvidence): readonly Excerpt[] =>
  Option.getOrElse(file.presentationExcerpts, () => file.excerpts);

const rankOf = (file: FileEvidence): number => Option.getOrElse(file.priority, () => file.score);

const byRank: Order.Order<FileEvidence> = Order.combineAll([
  Order.mapInput(Order.flip(Order.Number), rankOf),
  Order.mapInput(Order.flip(Order.Number), (file: FileEvidence) => file.score),
  Order.mapInput(Order.String, (file: FileEvidence) => file.path),
]);

const isPartial = (excerpt: Excerpt): boolean => Option.isSome(excerpt.range.bytes);

const fileLine = (file: FileEvidence): string => {
  const roles = choose(
    Arr.isReadonlyArrayNonEmpty(file.roles),
    Arr.join(file.roles, ", "),
    "relevant; role uncertain",
  );
  let shown = "locations only";
  if (Arr.isReadonlyArrayNonEmpty(excerptsOf(file))) {
    shown = "source below";
  } else if (file.sourceOmitted) {
    shown = "source omitted";
  }
  return `- ${quote(file.path)} — ${roles}; ${shown}`;
};

const tallyLines = (label: string, tallies: readonly Tally[]): readonly string[] =>
  pipe(
    tallies,
    Arr.map(({ kind, count }) => `${label}: ${quote(kind)}: ${String(count)}`),
  );

const headerLines = (
  result: RetrievalResult,
  files: readonly FileEvidence[],
): readonly string[] => {
  const context = result.repositoryContext;
  const agents = choose(
    Arr.isReadonlyArrayNonEmpty(context.instructionFiles),
    pipe(context.instructionFiles, Arr.map(quote), Arr.join(", ")),
    "none found",
  );
  const omitted = pipe(
    files,
    Arr.filter((file) => file.sourceOmitted),
  ).length;
  const incomplete = choose(result.status === "complete", "", "; discovery incomplete");
  const lookup = choose(context.lookupIncomplete, "; lookup incomplete", "");
  return [
    `Jevgrep: ${String(files.length)} relevant files${incomplete}.`,
    ...onlyIf(
      Arr.isReadonlyArrayEmpty(files) && result.status === "complete",
      "No confident match found under this root.",
    ),
    ...onlyIf(
      pipe(
        result.issues,
        Arr.some(({ kind }) => kind === "low_confidence_budget"),
      ),
      `No confident match within the navigation budget (${String(NAVIGATION_BYTE_BUDGET)} serialized bytes); narrow the root to continue.`,
    ),
    "Symbols use name@start-end. Roles are estimates; locations-only files remain reading leads.",
    `AGENTS.md lookup (root and returned-file ancestors): ${agents}${lookup}.`,
    ...onlyIf(result.status === "interrupted", "Interrupted."),
    ...onlyIf(omitted > NONE, `Source omitted: ${String(omitted)} file(s).`),
    ...tallyLines("Warning", result.warnings),
    ...tallyLines("Issue", result.issues),
    ...Option.match(result.providerFailure, {
      onNone: () => [],
      onSome: (failure) => [`Provider error: ${quote(failure)}`],
    }),
  ];
};

const fenceOf = (source: string): string => {
  const longest = pipe(
    Str.match(/`+/gu)(source),
    Option.map((runs) =>
      pipe(
        runs,
        Arr.map((run) => run.length + ONE),
        Arr.append(FENCE),
        Arr.max(Order.Number),
      ),
    ),
    Option.getOrElse(() => FENCE),
  );
  return Str.repeat(longest)("`");
};

const annotationOf = (excerpt: Excerpt): string =>
  Option.match(excerpt.range.bytes, {
    onNone: () => "",
    onSome: (bytes) =>
      ` (partial excerpt; UTF-8 bytes [${String(bytes.start)}, ${String(bytes.end)}))`,
  });

const bodyLines = (excerpt: Excerpt): readonly string[] => {
  const lines = linesOf(excerpt.source);
  const { range } = excerpt;
  const extra =
    isPartial(excerpt) &&
    lines.length > range.endLine - range.startLine + ONE &&
    Arr.last(lines).pipe(Option.contains(""));
  return choose(extra, Arr.dropRight(lines, ONE), lines);
};

const blockLines = (file: FileEvidence, excerpt: Excerpt): readonly string[] => {
  const fence = fenceOf(excerpt.source);
  const { range } = excerpt;
  return [
    "",
    `Source block ${quote(file.path)} lines ${String(range.startLine)}-${String(range.endLine)}${annotationOf(excerpt)}:`,
    fence,
    ...bodyLines(excerpt),
    fence,
  ];
};

const callLine = (call: FileEvidence["callLeads"][number]): string => {
  const bases = choose(
    Arr.isReadonlyArrayNonEmpty(call.unknownEarlierBases),
    `; earlier base(s) ${pipe(call.unknownEarlierBases, Arr.map(quote), Arr.join(", "))} not inspected`,
    "",
  );
  return `  Possible local call ${call.caller} -> ${call.name}: lines ${String(call.range.startLine)}-${String(call.range.endLine)}${bases}; runtime dispatch not verified.`;
};

const locationLines = (file: FileEvidence): readonly string[] => [
  `- ${quote(file.path)}`,
  ...pipe(
    file.leads,
    Arr.sortWith((lead) => lead.range.startLine, Order.Number),
    Arr.map(
      (lead) => `  ${lead.name}@${String(lead.range.startLine)}-${String(lead.range.endLine)}`,
    ),
  ),
  ...pipe(file.callLeads, Arr.map(callLine)),
  ...onlyIf(file.sourceOmitted, "  Some source omitted; locations remain available."),
];

/** @hime5 cc-jev-pruner.jevgrep-render.end */
const END = "\n\nEnd context.\n";

const suffixOf = (omitted: number): string =>
  `\nOutput truncated at the byte limit (${String(MAX_OUTPUT_BYTES)} bytes); ${String(omitted)} original bytes omitted.${END}`;

/** @hime5 cc-jev-pruner.jevgrep-render.clipping */
interface Clipping {
  readonly prefix: string;
  readonly bytes: number;
  readonly fence: string;
  readonly done: boolean;
}

const nextFence = (fence: string, line: string): string => {
  if (Str.isNonEmpty(fence)) {
    return choose(line === fence, "", fence);
  }
  return choose(/^`{3,}$/u.test(line), line, "");
};

const clipStep =
  (room: number) =>
  (state: Clipping, line: string): Clipping => {
    if (state.done) {
      return state;
    }
    const fence = nextFence(state.fence, line);
    const lineBytes = byteLength(line) + ONE;
    const closing = choose(Str.isNonEmpty(fence), byteLength(fence) + ONE, NONE);
    if (state.bytes + lineBytes + closing > room) {
      return { ...state, done: true };
    }
    return {
      prefix: `${state.prefix}${line}\n`,
      bytes: state.bytes + lineBytes,
      fence,
      done: false,
    };
  };

const truncated = (lines: readonly string[], outputBytes: number): string => {
  const room = MAX_OUTPUT_BYTES - byteLength(suffixOf(outputBytes));
  const clipped = foldLeft(
    lines,
    { prefix: "", bytes: NONE, fence: "", done: false },
    clipStep(room),
  );
  const closing = choose(Str.isNonEmpty(clipped.fence), `${clipped.fence}\n`, "");
  return `${clipped.prefix}${closing}${suffixOf(outputBytes - clipped.bytes)}`;
};

export const renderResult = (result: RetrievalResult): string => {
  const files = pipe(result.files, Arr.sortBy(byRank));
  const lines = [
    ...headerLines(result, files),
    ...pipe(files, Arr.map(fileLine)),
    "End file list. Declaration locations follow source.",
    ...pipe(
      files,
      Arr.flatMap((file) =>
        pipe(
          excerptsOf(file),
          Arr.flatMap((excerpt) => blockLines(file, excerpt)),
        ),
      ),
    ),
    "",
    "Declaration locations:",
    ...pipe(files, Arr.flatMap(locationLines)),
  ];
  const output = `${Arr.join(lines, "\n")}${END}`;
  const outputBytes = byteLength(output);
  if (outputBytes <= MAX_OUTPUT_BYTES) {
    return output;
  }
  return truncated(lines, outputBytes);
};
