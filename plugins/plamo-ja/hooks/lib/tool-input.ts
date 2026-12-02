import { isRecord } from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Effect, Predicate, String as Str, pipe } from "effect";

export const TRANSLATED_FIELDS: Readonly<Record<string, readonly string[]>> = {
  AskUserQuestion: [
    "questions[].question",
    "questions[].options[].label",
    "questions[].options[].description",
  ],
  mcp__hearthbot__post_message: ["text"],
  mcp__hearthbot__edit_message: ["text"],
  mcp__hearthbot__update_progress_checklist: ["text"],
};

const LIST = "[]";

type Replaced = readonly [unknown, readonly string[]];

const segmentsOf = (path: string): readonly string[] => Str.split(path, ".");

const listName = (segment: string): string => Str.slice(0, segment.length - LIST.length)(segment);

const textsAt = (node: unknown, segments: readonly string[]): readonly string[] => {
  if (!isRecord(node)) {
    return [];
  }
  return Arr.match(segments, {
    onEmpty: (): readonly string[] => [],
    onNonEmpty: ([segment, ...rest]) => {
      if (Str.endsWith(LIST)(segment)) {
        const items = node[listName(segment)];
        if (!Arr.isArray(items)) {
          return [];
        }
        return pipe(
          items,
          Arr.flatMap((item) => textsAt(item, rest)),
        );
      }
      if (Arr.isReadonlyArrayNonEmpty(rest)) {
        return textsAt(node[segment], rest);
      }
      const value = node[segment];
      if (Predicate.isString(value)) {
        return [value];
      }
      return [];
    },
  });
};

export const fieldTexts = (input: unknown, paths: readonly string[]): readonly string[] =>
  pipe(
    paths,
    Arr.flatMap((path) => textsAt(input, segmentsOf(path))),
  );

const replacedList = (
  node: Readonly<Record<string, unknown>>,
  name: string,
  rest: readonly string[],
  supply: readonly string[],
): Replaced => {
  const items = node[name];
  if (!Arr.isArray(items)) {
    return [node, supply];
  }
  const [left, replaced] = Arr.mapAccum(items, supply, (remaining, item: unknown) => {
    const [next, after] = replacedAt(item, rest, remaining);
    return [after, next];
  });
  return [{ ...node, [name]: replaced }, left];
};

const replacedLeaf = (
  node: Readonly<Record<string, unknown>>,
  segment: string,
  supply: readonly string[],
): Replaced => {
  if (!Predicate.isString(node[segment])) {
    return [node, supply];
  }
  return Arr.match(supply, {
    onEmpty: (): Replaced => [node, supply],
    onNonEmpty: ([next, ...after]): Replaced => [{ ...node, [segment]: next }, after],
  });
};

const replacedAt = (
  node: unknown,
  segments: readonly string[],
  supply: readonly string[],
): Replaced => {
  if (!isRecord(node)) {
    return [node, supply];
  }
  return Arr.match(segments, {
    onEmpty: (): Replaced => [node, supply],
    onNonEmpty: ([segment, ...rest]): Replaced => {
      if (Str.endsWith(LIST)(segment)) {
        return replacedList(node, listName(segment), rest, supply);
      }
      if (!Arr.isReadonlyArrayNonEmpty(rest)) {
        return replacedLeaf(node, segment, supply);
      }
      if (!Predicate.hasProperty(node, segment)) {
        return [node, supply];
      }
      const [next, after] = replacedAt(node[segment], rest, supply);
      return [{ ...node, [segment]: next }, after];
    },
  });
};

export const withTexts = (
  input: unknown,
  paths: readonly string[],
  texts: readonly string[],
): unknown => {
  const [done] = Arr.mapAccum(paths, { node: input, supply: texts }, (state, path) => {
    const [node, supply] = replacedAt(state.node, segmentsOf(path), state.supply);
    return [{ node, supply }, path];
  });
  return done.node;
};

export interface ToolInputTranslation {
  readonly value: unknown;
  readonly changed: boolean;
}

export const translateToolInput = <Failure, Needs>(
  input: unknown,
  paths: readonly string[],
  translate: (text: string) => Effect.Effect<string, Failure, Needs>,
): Effect.Effect<ToolInputTranslation, Failure, Needs> => {
  const texts = fieldTexts(input, paths);
  return Effect.forEach(texts, translate, { concurrency: "unbounded" }).pipe(
    Effect.map((translated) => ({
      value: withTexts(input, paths, translated),
      changed: pipe(
        Arr.zip(texts, translated),
        Arr.some(([before, after]) => before !== after),
      ),
    })),
  );
};
