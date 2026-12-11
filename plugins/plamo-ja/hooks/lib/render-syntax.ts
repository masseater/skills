import { Array as Arr, Number as Num, Option, String as Str } from "effect";
import { fromMarkdown } from "mdast-util-from-markdown";

/** @hime5 plamo-ja.hooks.lib.render-syntax.none */
const NONE = 0;
/** @hime5 plamo-ja.hooks.lib.render-syntax.one */
const ONE = 1;
/** @hime5 plamo-ja.hooks.lib.render-syntax.two */
const TWO = 2;
/** @hime5 plamo-ja.hooks.lib.render-syntax.checkbox-length */
const CHECKBOX_LENGTH = 3;
/** @hime5 plamo-ja.hooks.lib.render-syntax.mark-length */
const MARK_LENGTH = 1;
/** @hime5 plamo-ja.hooks.lib.render-syntax.min-fence */
const MIN_FENCE = 3;
/** @hime5 plamo-ja.hooks.lib.render-syntax.max-fence-indent */
const MAX_FENCE_INDENT = 3;
/** @hime5 plamo-ja.hooks.lib.render-syntax.max-heading-level */
const MAX_HEADING_LEVEL = 6;
/** @hime5 plamo-ja.hooks.lib.render-syntax.status-markers */
const STATUS_MARKERS: ReadonlySet<string> = new Set(["✓", "✱", "○"]);
/** @hime5 plamo-ja.hooks.lib.render-syntax.bullet-markers */
const BULLET_MARKERS: ReadonlySet<string> = new Set(["-", "*", "+"]);

const isAsciiDigit = (char: string): boolean => char >= "0" && char <= "9";

const isWhitespace = (char: string): boolean => Str.isEmpty(Str.trim(char));

const repeatedFenceRun = (text: string): Option.Option<string> => {
  const first = text[NONE];
  if (first !== "`" && first !== "~") {
    return Option.none();
  }
  let end = NONE;
  while (end < text.length && text[end] === first) {
    end += ONE;
  }
  if (end >= MIN_FENCE) {
    return Option.some(Str.slice(NONE, end)(text));
  }
  return Option.none();
};

export const fenceOf = (line: string): Option.Option<string> => {
  let spaces = NONE;
  while (spaces < line.length && line[spaces] === " ") {
    spaces += ONE;
  }
  if (spaces > MAX_FENCE_INDENT) {
    return Option.none();
  }
  return repeatedFenceRun(Str.slice(spaces)(line));
};

export const closesFence = (line: string, fence: string): boolean => {
  const closing = Str.trim(line);
  return Option.exists(
    repeatedFenceRun(closing),
    (run) =>
      run.length === closing.length &&
      Str.takeLeft(closing, MARK_LENGTH) === Str.takeLeft(fence, MARK_LENGTH) &&
      closing.length >= fence.length,
  );
};

const skipWhitespace = (text: string, start: number): number => {
  let pos = start;
  while (pos < text.length && isWhitespace(text[pos] ?? "")) {
    pos += ONE;
  }
  return pos;
};

const skipTaskCheckbox = (line: string, start: number): number => {
  const rest = Str.slice(start)(line);
  if (Str.startsWith("[ ]")(rest) || Str.startsWith("[x]")(rest) || Str.startsWith("[X]")(rest)) {
    const afterBox = start + CHECKBOX_LENGTH;
    const afterSpace = skipWhitespace(line, afterBox);
    if (afterSpace > afterBox) {
      return afterSpace;
    }
  }
  return start;
};

const orderedListPrefixEnd = (line: string, start: number): Option.Option<number> => {
  let digits = start;
  while (digits < line.length && isAsciiDigit(line[digits] ?? "")) {
    digits += ONE;
  }
  if (digits > start && (line[digits] === "." || line[digits] === ")")) {
    const afterSpace = skipWhitespace(line, digits + ONE);
    if (afterSpace > digits + ONE) {
      return Option.some(skipTaskCheckbox(line, afterSpace));
    }
  }
  return Option.none();
};

const listPrefixEnd = (line: string, start: number): Option.Option<number> => {
  const ch = line[start] ?? "";
  if (BULLET_MARKERS.has(ch)) {
    const afterSpace = skipWhitespace(line, start + ONE);
    if (afterSpace > start + ONE) {
      return Option.some(skipTaskCheckbox(line, afterSpace));
    }
  }
  return orderedListPrefixEnd(line, start);
};

const headingPrefixOf = (
  line: string,
  start: number,
): Option.Option<{ readonly prefix: string; readonly isHeading: boolean }> => {
  let hashes = start;
  while (hashes < line.length && line[hashes] === "#") {
    hashes += ONE;
  }
  const count = hashes - start;
  const afterSpace = skipWhitespace(line, hashes);
  if (Num.between({ minimum: ONE, maximum: MAX_HEADING_LEVEL })(count) && afterSpace > hashes) {
    return Option.some({ prefix: Str.slice(NONE, afterSpace)(line), isHeading: true });
  }
  return Option.none();
};

const quotePrefixOf = (
  line: string,
  start: number,
): { readonly prefix: string; readonly isHeading: boolean } => {
  const nextChar = line[start + ONE];
  let afterQuote = start + ONE;
  if (nextChar === " " || nextChar === "\t") {
    afterQuote = start + TWO;
  }
  return { prefix: Str.slice(NONE, afterQuote)(line), isHeading: false };
};

const statusPrefixOf = (
  line: string,
  start: number,
): Option.Option<{ readonly prefix: string; readonly isHeading: boolean }> => {
  const afterSpace = skipWhitespace(line, start + ONE);
  if (afterSpace > start + ONE) {
    return Option.some({ prefix: Str.slice(NONE, afterSpace)(line), isHeading: false });
  }
  return Option.none();
};

export const prefixOf = (
  line: string,
): Option.Option<{ readonly prefix: string; readonly isHeading: boolean }> => {
  const start = skipWhitespace(line, NONE);
  const first = line[start] ?? "";
  if (STATUS_MARKERS.has(first)) {
    return statusPrefixOf(line, start);
  }
  if (start <= MAX_FENCE_INDENT && first === "#") {
    return headingPrefixOf(line, start);
  }
  if (first === ">") {
    return Option.some(quotePrefixOf(line, start));
  }
  return Option.map(listPrefixEnd(line, start), (end) => ({
    prefix: Str.slice(NONE, end)(line),
    isHeading: false,
  }));
};

const isStrongParagraph = (
  children: readonly { readonly type: string; readonly value?: string }[],
): boolean => {
  const firstStrong = Option.exists(Arr.head(children), (child) => child.type === "strong");
  if (!firstStrong) {
    return false;
  }
  if (children.length === ONE) {
    return true;
  }
  return (
    children.length === TWO &&
    Option.exists(Arr.get(children, ONE), (child) => child.type === "text" && child.value === ":")
  );
};

export const isLabelLine = (line: string): boolean => {
  const tree = fromMarkdown(Str.trim(line));
  return (
    tree.children.length === ONE &&
    Option.exists(
      Arr.head(tree.children),
      (only) => only.type === "paragraph" && isStrongParagraph(only.children),
    )
  );
};

const isThematicBreak = (line: string): boolean => {
  const tree = fromMarkdown(line);
  return (
    tree.children.length === ONE &&
    Option.exists(Arr.head(tree.children), (first) => first.type === "thematicBreak")
  );
};

export const isVerbatim = (line: string): boolean =>
  Str.isEmpty(Str.trim(line)) || Str.startsWith("|")(Str.trimStart(line)) || isThematicBreak(line);
