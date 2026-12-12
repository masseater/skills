import { jsonParsed } from "./backend.js";
import { classifyInformation } from "./bash-retention.js";
import {
  commandSegments,
  hasCompoundChar,
  hasDocumentCommand,
  isBuildSegment,
  isIdentChar,
  isIdentStart,
  isSearchSegment,
} from "./output-classify-command.js";
import { DIFF_HEADS, MARKUP_HEADS } from "./output-classify-tables.js";
import { estimateTokens } from "./tokens.js";
import { Array as Arr, Option, String as Str, pipe } from "./vendor/effect.js";

export { simpleCommand } from "./output-classify-command.js";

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
/** @hime5 cc-jev-pruner.hooks-output-classify.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-output-classify.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.hooks-output-classify.min-tag-length */
const MIN_TAG_LENGTH = 3;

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

const charAt = (text: string, pos: number): string => Option.getOrElse(Str.at(pos)(text), () => "");

const isTagNameChar = (ch: string): boolean =>
  isIdentChar(ch) || ch === ":" || ch === "." || ch === "-";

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
  if (!isIdentStart(charAt(head, ONE))) {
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
