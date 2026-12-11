import { jsonParsed } from "./backend.ts";
import { classifyInformation } from "./bash-retention.ts";
import {
  COMPOUND_CHARS,
  DIFF_HEADS,
  DIRECT_BUILD_PROGRAMS,
  DOCUMENT_PROGRAMS,
  JS_BUILD_SCRIPTS,
  JS_DIRECT_SUBCOMMANDS,
  JS_RUNNERS,
  MARKUP_HEADS,
  NATIVE_BUILD_SUBCOMMANDS,
  PIPED_DOCUMENT_PROGRAMS,
  SEARCH_PROGRAMS,
  SEPARATORS,
} from "./output-classify-tables.ts";
import { estimateTokens } from "./tokens.ts";
import { Array as Arr, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";
import { parse } from "./vendor/shell-quote.js";

/** @hime5 cc-jev-pruner.hooks-output-classify.min-output-tokens */
export const MIN_OUTPUT_TOKENS = 10_000;
/** @hime5 cc-jev-pruner.hooks-output-classify.binary-sample-chars */
const BINARY_SAMPLE_CHARS = 4000;
/** @hime5 cc-jev-pruner.hooks-output-classify.binary-control-ratio */
const BINARY_CONTROL_RATIO = 0.05;
/** @hime5 cc-jev-pruner.hooks-output-classify.tab */
const TAB = 9;
/** @hime5 cc-jev-pruner.hooks-output-classify.carriage-return */
const CARRIAGE_RETURN = 13;
/** @hime5 cc-jev-pruner.hooks-output-classify.space */
const SPACE = 32;
/** @hime5 cc-jev-pruner.hooks-output-classify.delete */
const DELETE = 127;
/** @hime5 cc-jev-pruner.hooks-output-classify.first */
const FIRST = 0;

/** @hime5 cc-jev-pruner.hooks-output-classify.output-category */
export type OutputCategory = "build" | "search" | "document" | "unknown";

export const exceedsOutputThreshold = (output: string, minTokens: number): boolean =>
  estimateTokens(output) > Math.max(MIN_OUTPUT_TOKENS, minTokens);

const isControl = (code: number): boolean =>
  code < TAB || (code > CARRIAGE_RETURN && code < SPACE) || code === DELETE;

export const looksBinary = (output: string): boolean => {
  if (Str.includes("\u0000")(output)) {
    return true;
  }
  const sample = Str.slice(FIRST, BINARY_SAMPLE_CHARS)(output);
  const control = pipe(
    Arr.fromIterable(sample),
    Arr.filter((char) =>
      Str.codePointAt(FIRST)(char).pipe(
        Option.getOrElse(() => FIRST),
        isControl,
      ),
    ),
  ).length;
  return control > Str.length(sample) * BINARY_CONTROL_RATIO;
};

const parsesAsJson = (output: string): boolean => Option.isSome(jsonParsed(output));

const isAsciiLetter = (char: string): boolean =>
  (char >= "A" && char <= "Z") || (char >= "a" && char <= "z");

const isAsciiDigit = (char: string): boolean => char >= "0" && char <= "9";

const isAssignmentWord = (word: string): boolean => {
  const eq = Str.indexOf("=")(word);
  if (Option.isNone(eq) || eq.value === FIRST) {
    return false;
  }
  const name = Str.slice(FIRST, eq.value)(word);
  const chars = Arr.fromIterable(name);
  return (
    Arr.head(chars).pipe(Option.exists((first) => isAsciiLetter(first) || first === "_")) &&
    pipe(
      chars,
      Arr.every((char) => isAsciiLetter(char) || isAsciiDigit(char) || char === "_"),
    )
  );
};

const ONE = 1;
const TWO = 2;
const MIN_TAG_LENGTH = 3;

const charAt = (text: string, pos: number): string => Option.getOrElse(Str.at(pos)(text), () => "");

const basenameOf = (value: string): string =>
  Option.getOrElse(Arr.last(Str.split("/")(value)), () => value);

const hasCompoundChar = (command: string): boolean =>
  pipe(
    Arr.fromIterable(command),
    Arr.some((char) => COMPOUND_CHARS.has(char)),
  );

const isSeparatorEntry = (entry: ReturnType<typeof parse>[number]): boolean =>
  !Predicate.isString(entry) && "op" in entry && SEPARATORS.has(entry.op);

interface SegmentFold {
  readonly segments: readonly (readonly string[])[];
  readonly current: readonly string[];
}

const stepSegment = (fold: SegmentFold, entry: ReturnType<typeof parse>[number]): SegmentFold => {
  if (Predicate.isString(entry)) {
    return { segments: fold.segments, current: Arr.append(fold.current, entry) };
  }
  if (isSeparatorEntry(entry) && Arr.isReadonlyArrayNonEmpty(fold.current)) {
    return { segments: Arr.append(fold.segments, fold.current), current: [] };
  }
  return fold;
};

const commandSegments = (command: string): readonly (readonly string[])[] => {
  const entries = parse(command, (key) => `$${key}`);
  const initial: SegmentFold = { segments: [], current: [] };
  const done = Arr.reduce(entries, initial, stepSegment);
  if (Arr.isReadonlyArrayNonEmpty(done.current)) {
    return Arr.append(done.segments, done.current);
  }
  return done.segments;
};

const programAndArgs = (
  words: readonly string[],
): Option.Option<{ readonly program: string; readonly args: readonly string[] }> =>
  pipe(
    Arr.findFirstIndex(words, (word) => !isAssignmentWord(word)),
    Option.map((index) => ({
      program: basenameOf(words.at(index) ?? ""),
      args: Arr.drop(words, index + ONE),
    })),
  );

export const simpleCommand = (command: string): string => {
  if (hasCompoundChar(command)) {
    return "";
  }
  const segments = commandSegments(command);
  if (segments.length !== ONE) {
    return "";
  }
  return pipe(
    programAndArgs(segments[FIRST] ?? []),
    Option.map(({ program, args }) => Arr.join([program, ...args], " ")),
    Option.getOrElse(() => ""),
  );
};

const isTagNameChar = (ch: string): boolean =>
  isAsciiLetter(ch) || isAsciiDigit(ch) || ch === "_" || ch === ":" || ch === "." || ch === "-";

const isTagEnd = (head: string, pos: number, ch: string): boolean =>
  ch === " " ||
  ch === "\t" ||
  ch === "\n" ||
  ch === "\r" ||
  ch === ">" ||
  Str.startsWith("/>", pos)(head);

const looksMarkupTag = (head: string): boolean => {
  if (!Str.startsWith("<")(head) || head.length < MIN_TAG_LENGTH) {
    return false;
  }
  const first = charAt(head, ONE);
  if (!isAsciiLetter(first) && first !== "_") {
    return false;
  }
  let pos = TWO;
  while (pos < head.length && isTagNameChar(charAt(head, pos))) {
    pos += ONE;
  }
  return pos < head.length && isTagEnd(head, pos, charAt(head, pos));
};

const hasDiffLine = (output: string): boolean =>
  pipe(
    Str.split("\n")(output),
    Arr.some((line) =>
      pipe(
        DIFF_HEADS,
        Arr.some((prefix) => Str.startsWith(prefix)(line)),
      ),
    ),
  );

const looksMarkup = (head: string, output: string): boolean =>
  pipe(
    MARKUP_HEADS,
    Arr.some((prefix) => Str.startsWith(prefix)(head)),
  ) ||
  looksMarkupTag(head) ||
  hasDiffLine(output);

const matchesDocumentProgram = (program: string, allowDiff: boolean): boolean => {
  if (allowDiff) {
    return DOCUMENT_PROGRAMS.has(program);
  }
  return PIPED_DOCUMENT_PROGRAMS.has(program);
};

const isDocumentSegment = (words: readonly string[], allowDiff: boolean): boolean =>
  Option.exists(programAndArgs(words), ({ program, args }) => {
    if (matchesDocumentProgram(program, allowDiff)) {
      return true;
    }
    if (program === "git") {
      return Option.exists(Arr.head(args), (sub) => sub === "diff" || sub === "show");
    }
    return false;
  });

const isSearchSegment = (words: readonly string[]): boolean =>
  Option.exists(programAndArgs(words), ({ program, args }) => {
    if (SEARCH_PROGRAMS.has(program)) {
      return true;
    }
    return program === "git" && Option.contains(Arr.head(args), "grep");
  });

const isJsBuildScript = (name: string): boolean => {
  const head = pipe(
    Str.split(":")(name),
    Arr.head,
    Option.getOrElse(() => name),
  );
  return JS_BUILD_SCRIPTS.has(head);
};

const isJsBuildArgs = (args: readonly string[]): boolean => {
  const first = args[FIRST] ?? "";
  if (JS_DIRECT_SUBCOMMANDS.has(first)) {
    return true;
  }
  if (first === "run") {
    return isJsBuildScript(args.at(ONE) ?? "");
  }
  return isJsBuildScript(first);
};

const isBuildSegment = (words: readonly string[]): boolean =>
  Option.exists(programAndArgs(words), ({ program, args }) => {
    if (DIRECT_BUILD_PROGRAMS.has(program)) {
      return true;
    }
    if (JS_RUNNERS.has(program)) {
      return isJsBuildArgs(args);
    }
    if (program === "cargo" || program === "go") {
      return Option.exists(Arr.head(args), (sub) => NATIVE_BUILD_SUBCOMMANDS.has(sub));
    }
    return program === "cmake" && Option.contains(Arr.head(args), "--build");
  });

const hasDocumentCommand = (command: string): boolean => {
  const segments = commandSegments(command);
  const isSimple = !hasCompoundChar(command) && segments.length === ONE;
  if (isSimple && isDocumentSegment(segments[FIRST] ?? [], true)) {
    return true;
  }
  return pipe(
    segments,
    Arr.some((segment) => isDocumentSegment(segment, false)),
  );
};

export const looksStructured = (command: string, output: string): boolean => {
  const head = Str.trimStart(output);
  const jsonHead = Str.startsWith("{")(head) || Str.startsWith("[")(head);
  if (jsonHead && parsesAsJson(output)) {
    return true;
  }
  return looksMarkup(head, output) || hasDocumentCommand(command);
};

const classifySimpleSegment = (only: readonly string[]): OutputCategory => {
  if (isSearchSegment(only)) {
    return "search";
  }
  if (isBuildSegment(only)) {
    return "build";
  }
  return "unknown";
};

export const classifyOutput = (command: string, output: string): OutputCategory => {
  if (looksStructured(command, output) || classifyInformation(output) === "reference") {
    return "document";
  }
  if (hasCompoundChar(command)) {
    return "unknown";
  }
  const segments = commandSegments(command);
  if (segments.length !== ONE) {
    return "unknown";
  }
  return classifySimpleSegment(segments[FIRST] ?? []);
};
