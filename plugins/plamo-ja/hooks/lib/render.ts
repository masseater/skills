import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";
import type { Node, Parent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";

export type TranslateBatch<Failure, Needs> = (
  sources: readonly string[],
) => Effect.Effect<readonly string[], Failure, Needs>;

/** @hime5 plamo-ja.hooks.lib.render.rendered */
export interface Rendered {
  readonly text: string;
  readonly fence: Option.Option<string>;
}

/** @hime5 plamo-ja.hooks.lib.render.japanese */
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu;
/** @hime5 plamo-ja.hooks.lib.render.newline */
const NEWLINE = "\n";
/** @hime5 plamo-ja.hooks.lib.render.none */
const NONE = 0;
/** @hime5 plamo-ja.hooks.lib.render.mark-length */
const MARK_LENGTH = 1;
/** @hime5 plamo-ja.hooks.lib.render.min-fence */
const MIN_FENCE = 3;
/** @hime5 plamo-ja.hooks.lib.render.max-fence-indent */
const MAX_FENCE_INDENT = 3;
/** @hime5 plamo-ja.hooks.lib.render.max-heading-level */
const MAX_HEADING_LEVEL = 6;
/** @hime5 plamo-ja.hooks.lib.render.japanese-weight */
const JAPANESE_WEIGHT = 3;
/** @hime5 plamo-ja.hooks.lib.render.long-latin */
const LONG_LATIN = 40;
/** @hime5 plamo-ja.hooks.lib.render.few-japanese */
const FEW_JAPANESE = 5;
/** @hime5 plamo-ja.hooks.lib.render.growth */
const GROWTH = 3;
/** @hime5 plamo-ja.hooks.lib.render.growth-margin */
const GROWTH_MARGIN = 200;
/** @hime5 plamo-ja.hooks.lib.render.status-markers */
const STATUS_MARKERS: ReadonlySet<string> = new Set(["✓", "✱", "○"]);
/** @hime5 plamo-ja.hooks.lib.render.bullet-markers */
const BULLET_MARKERS: ReadonlySet<string> = new Set(["-", "*", "+"]);

const isAsciiLetter = (char: string): boolean =>
  (char >= "A" && char <= "Z") || (char >= "a" && char <= "z");

const isAsciiDigit = (char: string): boolean => char >= "0" && char <= "9";

const isWhitespace = (char: string): boolean => Str.isEmpty(Str.trim(char));

const countJapanese = (text: string): number =>
  pipe(
    Str.match(JAPANESE)(text),
    Option.match({ onNone: () => NONE, onSome: (found) => found.length }),
  );

const countLatin = (text: string): number => {
  let total = NONE;
  for (const char of text) {
    if (isAsciiLetter(char)) {
      total += 1;
    }
  }
  return total;
};

const isParent = (node: Node): node is Parent => "children" in node;

const visibleProse = (text: string): string => {
  const tree = fromMarkdown(text);
  const parts: string[] = [];
  const visit = (node: Node): void => {
    if (node.type === "inlineCode" || node.type === "code") {
      return;
    }
    if (node.type === "text" && "value" in node && typeof node.value === "string") {
      const words = pipe(
        Str.split(/\s+/u)(node.value),
        Arr.filter((word) => !URL.canParse(word)),
      );
      parts.push(Arr.join(words, " "));
      return;
    }
    if (isParent(node)) {
      for (const child of node.children) {
        visit(child);
      }
    }
  };
  visit(tree);
  return Arr.join(parts, " ");
};

const latinIn = (text: string): number => countLatin(visibleProse(text));

const needsTranslation = (text: string): boolean => {
  const prose = visibleProse(text);
  const latin = countLatin(prose);
  return latin > NONE && countJapanese(prose) * JAPANESE_WEIGHT <= latin;
};

export const looksBroken = (en: string, ja: string): boolean => {
  if (latinIn(en) >= LONG_LATIN && countJapanese(ja) < FEW_JAPANESE) {
    return true;
  }
  return ja.length > en.length * GROWTH + GROWTH_MARGIN;
};

/** @hime5 plamo-ja.hooks.lib.render.segment */
type Segment =
  | { readonly kind: "text"; readonly text: string }
  | {
      readonly kind: "unit";
      readonly prefix: string;
      readonly en: string;
      readonly newline: boolean;
    };

/** @hime5 plamo-ja.hooks.lib.render.open-unit */
interface OpenUnit {
  readonly prefix: string;
  readonly parts: readonly string[];
  readonly newline: boolean;
}

/** @hime5 plamo-ja.hooks.lib.render.fold */
interface Fold {
  readonly fence: Option.Option<string>;
  readonly out: readonly Segment[];
  readonly unit: Option.Option<OpenUnit>;
}

const textOf = (raw: string): Segment => ({ kind: "text", text: raw });

const indentOf = (line: string): string =>
  Str.slice(NONE, line.length - Str.trimStart(line).length)(line);

const stripLineEnd = (raw: string): string =>
  Str.endsWith(NEWLINE)(raw) ? Str.slice(NONE, -NEWLINE.length)(raw) : raw;

const repeatedFenceRun = (text: string): Option.Option<string> => {
  const first = text[NONE];
  if (first !== "`" && first !== "~") {
    return Option.none();
  }
  let end = NONE;
  while (end < text.length && text[end] === first) {
    end += 1;
  }
  return end >= MIN_FENCE ? Option.some(Str.slice(NONE, end)(text)) : Option.none();
};

const fenceOf = (line: string): Option.Option<string> => {
  let spaces = NONE;
  while (spaces < line.length && line[spaces] === " ") {
    spaces += 1;
  }
  if (spaces > MAX_FENCE_INDENT) {
    return Option.none();
  }
  return repeatedFenceRun(Str.slice(spaces)(line));
};

const closesFence = (line: string, fence: string): boolean => {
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
    pos += 1;
  }
  return pos;
};

const skipTaskCheckbox = (line: string, start: number): number => {
  const rest = Str.slice(start)(line);
  if (Str.startsWith("[ ]")(rest) || Str.startsWith("[x]")(rest) || Str.startsWith("[X]")(rest)) {
    const afterBox = start + 3;
    const afterSpace = skipWhitespace(line, afterBox);
    if (afterSpace > afterBox) {
      return afterSpace;
    }
  }
  return start;
};

const listPrefixEnd = (line: string, start: number): Option.Option<number> => {
  const ch = line[start] ?? "";
  if (BULLET_MARKERS.has(ch)) {
    const afterSpace = skipWhitespace(line, start + 1);
    if (afterSpace > start + 1) {
      return Option.some(skipTaskCheckbox(line, afterSpace));
    }
  }
  let digits = start;
  while (digits < line.length && isAsciiDigit(line[digits] ?? "")) {
    digits += 1;
  }
  if (digits > start && (line[digits] === "." || line[digits] === ")")) {
    const afterSpace = skipWhitespace(line, digits + 1);
    if (afterSpace > digits + 1) {
      return Option.some(skipTaskCheckbox(line, afterSpace));
    }
  }
  return Option.none();
};

const prefixOf = (
  line: string,
): Option.Option<{ readonly prefix: string; readonly isHeading: boolean }> => {
  const start = skipWhitespace(line, NONE);
  const first = line[start] ?? "";

  if (STATUS_MARKERS.has(first)) {
    const afterSpace = skipWhitespace(line, start + 1);
    if (afterSpace > start + 1) {
      return Option.some({ prefix: Str.slice(NONE, afterSpace)(line), isHeading: false });
    }
  }

  if (start <= MAX_FENCE_INDENT && first === "#") {
    let hashes = start;
    while (hashes < line.length && line[hashes] === "#") {
      hashes += 1;
    }
    const count = hashes - start;
    const afterSpace = skipWhitespace(line, hashes);
    if (count >= 1 && count <= MAX_HEADING_LEVEL && afterSpace > hashes) {
      return Option.some({ prefix: Str.slice(NONE, afterSpace)(line), isHeading: true });
    }
  }

  if (first === ">") {
    const afterQuote = line[start + 1] === " " || line[start + 1] === "\t" ? start + 2 : start + 1;
    return Option.some({ prefix: Str.slice(NONE, afterQuote)(line), isHeading: false });
  }

  return Option.map(listPrefixEnd(line, start), (end) => ({
    prefix: Str.slice(NONE, end)(line),
    isHeading: false,
  }));
};

const isLabelLine = (line: string): boolean => {
  const tree = fromMarkdown(Str.trim(line));
  if (tree.children.length !== 1) {
    return false;
  }
  const only = tree.children[NONE];
  if (only === undefined || only.type !== "paragraph") {
    return false;
  }
  const firstChild = only.children[NONE];
  if (only.children.length === 1 && firstChild !== undefined && firstChild.type === "strong") {
    return true;
  }
  const secondChild = only.children[1];
  return (
    only.children.length === 2 &&
    firstChild !== undefined &&
    firstChild.type === "strong" &&
    secondChild !== undefined &&
    secondChild.type === "text" &&
    secondChild.value === ":"
  );
};

const isThematicBreak = (line: string): boolean => {
  const tree = fromMarkdown(line);
  const first = tree.children[NONE];
  return tree.children.length === 1 && first !== undefined && first.type === "thematicBreak";
};

const isVerbatim = (line: string): boolean =>
  Str.isEmpty(Str.trim(line)) || Str.startsWith("|")(Str.trimStart(line)) || isThematicBreak(line);

const ending = (newline: boolean): string => {
  if (newline) {
    return NEWLINE;
  }
  return "";
};

const segmentOf = (unit: OpenUnit): Segment => {
  const en = Arr.join(unit.parts, " ");
  if (needsTranslation(en)) {
    return { kind: "unit", prefix: unit.prefix, en, newline: unit.newline };
  }
  return { kind: "text", text: `${unit.prefix}${en}${ending(unit.newline)}` };
};

const flushed = (fold: Fold): Fold =>
  Option.match(fold.unit, {
    onNone: () => fold,
    onSome: (unit) => ({
      ...fold,
      unit: Option.none(),
      out: Arr.append(fold.out, segmentOf(unit)),
    }),
  });

const verbatim = (fold: Fold, raw: string): Fold => {
  const done = flushed(fold);
  return { ...done, out: Arr.append(done.out, textOf(raw)) };
};

const opened = (fold: Fold, unit: OpenUnit): Fold => ({
  ...flushed(fold),
  unit: Option.some(unit),
});

const continued = (fold: Fold, line: string, newline: boolean): Fold =>
  Option.match(fold.unit, {
    onNone: () => opened(fold, { prefix: indentOf(line), parts: [Str.trim(line)], newline }),
    onSome: (unit) => ({
      ...fold,
      unit: Option.some({ ...unit, parts: Arr.append(unit.parts, Str.trim(line)), newline }),
    }),
  });

const prose = (fold: Fold, line: string, newline: boolean): Fold => {
  const found = prefixOf(line);
  if (Option.isSome(found)) {
    const rest = Str.trim(Str.slice(found.value.prefix.length)(line));
    const next = opened(fold, { prefix: found.value.prefix, parts: [rest], newline });
    if (found.value.isHeading) {
      return flushed(next);
    }
    return next;
  }
  if (isLabelLine(line)) {
    return flushed(opened(fold, { prefix: indentOf(line), parts: [Str.trim(line)], newline }));
  }
  return continued(fold, line, newline);
};

const insideFence = (fold: Fold, raw: string, fence: string): Fold => {
  const line = stripLineEnd(raw);
  const out = Arr.append(fold.out, textOf(raw));
  if (closesFence(line, fence)) {
    return { ...fold, out, fence: Option.none() };
  }
  return { ...fold, out };
};

const pushed = (fold: Fold, raw: string): Fold => {
  if (Option.isSome(fold.fence)) {
    return insideFence(fold, raw, fold.fence.value);
  }
  const newline = Str.endsWith(NEWLINE)(raw);
  const line = stripLineEnd(raw);
  const fence = fenceOf(line);
  if (Option.isSome(fence)) {
    return { ...verbatim(fold, raw), fence };
  }
  if (isVerbatim(line)) {
    return verbatim(fold, raw);
  }
  return prose(fold, line, newline);
};

const step = (fold: Fold, raw: string): [Fold, string] => [pushed(fold, raw), raw];

const segmented = (lines: readonly string[], fence: Option.Option<string>): Fold => {
  const start: Fold = { fence, out: [], unit: Option.none() };
  const [done] = Arr.mapAccum(lines, start, step);
  return flushed(done);
};

const sourcesOf = (segments: readonly Segment[]): readonly string[] =>
  pipe(
    segments,
    Arr.flatMap((segment) => {
      if (segment.kind === "unit") {
        return [segment.en];
      }
      return [];
    }),
  );

export const splitLines = (text: string): readonly string[] => {
  if (Str.isEmpty(text)) {
    return [];
  }
  const parts = Str.split(NEWLINE)(text);
  const out: string[] = [];
  for (let index = NONE; index < parts.length; index += 1) {
    const part = parts[index] ?? "";
    const isLast = index === parts.length - 1;
    if (isLast) {
      if (Str.isNonEmpty(part)) {
        out.push(part);
      }
    } else {
      out.push(`${part}${NEWLINE}`);
    }
  }
  return out;
};

export const translatableUnits = (text: string): readonly string[] =>
  sourcesOf(segmented(splitLines(text), Option.none()).out);

const shownOf = (segment: Segment, translations: readonly string[], next: number): string => {
  if (segment.kind === "text") {
    return segment.text;
  }
  const shown = pipe(
    Arr.get(translations, next),
    Option.getOrElse(() => segment.en),
  );
  return `${segment.prefix}${shown}${ending(segment.newline)}`;
};

const joined = (segments: readonly Segment[], translations: readonly string[]): string =>
  pipe(
    segments,
    Arr.mapAccum(NONE, (next, segment): [number, string] => [
      next + Number(segment.kind === "unit"),
      shownOf(segment, translations, next),
    ]),
    ([, parts]) => Arr.join(parts, ""),
  );

export const renderLines = <Failure, Needs>(
  lines: readonly string[],
  fence: Option.Option<string>,
  translateBatch: TranslateBatch<Failure, Needs>,
): Effect.Effect<Rendered, Failure, Needs> => {
  const fold = segmented(lines, fence);
  const sources = sourcesOf(fold.out);
  const translations = Effect.suspend(() => {
    if (Arr.isReadonlyArrayEmpty(sources)) {
      return Effect.succeed<readonly string[]>([]);
    }
    return translateBatch(sources);
  });
  return translations.pipe(
    Effect.map((done) => ({ text: joined(fold.out, done), fence: fold.fence })),
  );
};
