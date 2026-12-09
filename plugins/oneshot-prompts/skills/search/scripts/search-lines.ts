import { Array as Arr, Option, String as Str, pipe } from "effect";

import type { Prompt } from "#/lib/prompts.ts";

/** @hime5 oneshot-prompts.search.search-lines.preview-length */
const PREVIEW_LENGTH = 60;
/** @hime5 oneshot-prompts.search.search-lines.ellipsis */
const ELLIPSIS = "…";
/** @hime5 oneshot-prompts.search.search-lines.empty */
const EMPTY = "";

export const previewOf = (text: string): string => {
  const first = pipe(
    Str.split(text, "\n"),
    Arr.head,
    Option.getOrElse(() => EMPTY),
  );
  return pipe(
    first,
    Option.liftPredicate((line) => line.length > PREVIEW_LENGTH),
    Option.match({
      onNone: () => first,
      onSome: (line) => `${Str.takeLeft(line, PREVIEW_LENGTH)}${ELLIPSIS}`,
    }),
  );
};

const matchesLevel =
  (level: Option.Option<number>) =>
  (prompt: Prompt): boolean =>
    Option.match(level, { onNone: () => true, onSome: (wanted) => prompt.level === wanted });

const matchesKeywords =
  (keywords: readonly string[]) =>
  (prompt: Prompt): boolean => {
    const haystack = Str.toLowerCase(`${prompt.id}\n${prompt.text}`);
    return pipe(
      keywords,
      Arr.every((keyword) => Str.includes(Str.toLowerCase(keyword))(haystack)),
    );
  };

export const searchLines = (
  prompts: readonly Prompt[],
  keywords: readonly string[],
  level: Option.Option<number>,
): readonly string[] =>
  pipe(
    prompts,
    Arr.filter(matchesLevel(level)),
    Arr.filter(matchesKeywords(keywords)),
    Arr.map((prompt) => `${prompt.id}\tL${String(prompt.level)}\t${previewOf(prompt.text)}`),
  );
