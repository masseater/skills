import { Array as Arr, Effect, Option, Record as Rec, String as Str, pipe } from "effect";

export type TranslateBatch<Failure, Needs> = (
  sources: readonly string[],
) => Effect.Effect<readonly string[], Failure, Needs>;

/** @hime5 plamo-ja.hooks.lib.render.rendered */
export interface Rendered {
  readonly text: string;
  readonly fence: Option.Option<string>;
}

/** @hime5 plamo-ja.hooks.lib.render.fence */
const FENCE = /^ {0,3}(?<fence>`{3,}|~{3,})/u;
/** @hime5 plamo-ja.hooks.lib.render.block-prefix */
const BLOCK_PREFIX =
  /^(?<prefix>\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?|\s*[✓✱○]\s+|\s{0,3}#{1,6}\s+|\s*>\s?)/u;
/** @hime5 plamo-ja.hooks.lib.render.heading */
const HEADING = /^\s{0,3}#{1,6}\s+$/u;
/** @hime5 plamo-ja.hooks.lib.render.label */
const LABEL = /^\s*(?<mark>\*\*|__)[^*_]+\k<mark>:?\s*$/u;
/** @hime5 plamo-ja.hooks.lib.render.table-row */
const TABLE_ROW = /^\s*\|/u;
/** @hime5 plamo-ja.hooks.lib.render.thematic-break */
const THEMATIC_BREAK = /^\s{0,3}(?<mark>[-*_])(?:\s*\k<mark>){2,}\s*$/u;
/** @hime5 plamo-ja.hooks.lib.render.closing-fence */
const CLOSING_FENCE = /^(?:`{3,}|~{3,})$/u;
/** @hime5 plamo-ja.hooks.lib.render.indent */
const INDENT = /^(?<indent>\s*)/u;
/** @hime5 plamo-ja.hooks.lib.render.japanese */
const JAPANESE = /[぀-ヿ㐀-鿿ｦ-ﾟ]/gu;
/** @hime5 plamo-ja.hooks.lib.render.latin */
const LATIN = /[A-Za-z]/gu;
/** @hime5 plamo-ja.hooks.lib.render.inline-code */
const INLINE_CODE = /`[^`]*`/gu;
/** @hime5 plamo-ja.hooks.lib.render.link-target */
const LINK_TARGET = /\]\([^)]*\)/gu;
/** @hime5 plamo-ja.hooks.lib.render.web-address */
const WEB_ADDRESS = /https?:\/\/\S+/gu;
/** @hime5 plamo-ja.hooks.lib.render.line */
const LINE = /[^\n]*\n|[^\n]+$/gu;
/** @hime5 plamo-ja.hooks.lib.render.newline */
const NEWLINE = "\n";
/** @hime5 plamo-ja.hooks.lib.render.line-end */
const LINE_END = /\n$/u;
/** @hime5 plamo-ja.hooks.lib.render.none */
const NONE = 0;
/** @hime5 plamo-ja.hooks.lib.render.mark-length */
const MARK_LENGTH = 1;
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

const count = (text: string, pattern: RegExp): number =>
  pipe(
    Str.match(pattern)(text),
    Option.match({ onNone: () => NONE, onSome: (found) => found.length }),
  );

const groupOf =
  (pattern: RegExp, name: string) =>
  (text: string): Option.Option<string> =>
    pipe(
      Str.match(pattern)(text),
      Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
      Option.flatMap(Rec.get(name)),
    );

const fenceOf = groupOf(FENCE, "fence");
const prefixOf = groupOf(BLOCK_PREFIX, "prefix");
const indentOf = (line: string): string =>
  pipe(
    groupOf(INDENT, "indent")(line),
    Option.getOrElse(() => ""),
  );

const withoutCode = (text: string): string =>
  pipe(
    text,
    Str.replaceAll(INLINE_CODE, ""),
    Str.replaceAll(LINK_TARGET, "]"),
    Str.replaceAll(WEB_ADDRESS, ""),
  );

const latinIn = (text: string): number => count(withoutCode(text), LATIN);

const needsTranslation = (text: string): boolean => {
  const latin = latinIn(text);
  return latin > NONE && count(withoutCode(text), JAPANESE) * JAPANESE_WEIGHT <= latin;
};

export const looksBroken = (en: string, ja: string): boolean => {
  if (latinIn(en) >= LONG_LATIN && count(ja, JAPANESE) < FEW_JAPANESE) {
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

const closesFence = (line: string, fence: string): boolean => {
  const closing = Str.trim(line);
  return (
    CLOSING_FENCE.test(closing) &&
    Str.takeLeft(closing, MARK_LENGTH) === Str.takeLeft(fence, MARK_LENGTH) &&
    closing.length >= fence.length
  );
};

const isVerbatim = (line: string): boolean =>
  Str.isEmpty(Str.trim(line)) || TABLE_ROW.test(line) || THEMATIC_BREAK.test(line);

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
  const prefix = prefixOf(line);
  if (Option.isSome(prefix)) {
    const rest = Str.trim(Str.slice(prefix.value.length)(line));
    const next = opened(fold, { prefix: prefix.value, parts: [rest], newline });
    if (HEADING.test(prefix.value)) {
      return flushed(next);
    }
    return next;
  }
  if (LABEL.test(line)) {
    return flushed(opened(fold, { prefix: indentOf(line), parts: [Str.trim(line)], newline }));
  }
  return continued(fold, line, newline);
};

const insideFence = (fold: Fold, raw: string, fence: string): Fold => {
  const line = Str.replace(LINE_END, "")(raw);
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
  const line = Str.replace(LINE_END, "")(raw);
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

export const splitLines = (text: string): readonly string[] =>
  pipe(
    Str.match(LINE)(text),
    Option.match({ onNone: (): readonly string[] => [], onSome: (lines) => [...lines] }),
  );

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
