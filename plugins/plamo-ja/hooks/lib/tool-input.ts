import { isRecord } from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Effect, Predicate, String as Str, pipe } from "effect";

/** @hime5 plamo-ja.hooks.lib.tool-input.translated-fields */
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

/** @hime5 plamo-ja.hooks.lib.tool-input.list */
const LIST = "[]";
/** @hime5 plamo-ja.hooks.lib.tool-input.none */
const NONE = 0;

/** @hime5 plamo-ja.hooks.lib.tool-input.node */
type Node = Readonly<Record<string, unknown>>;

/** @hime5 plamo-ja.hooks.lib.tool-input.replaced */
type Replaced = readonly [unknown, readonly string[]];

const segmentsOf = (path: string): readonly string[] => Str.split(path, ".");

const listName = (segment: string): string =>
  Str.slice(NONE, segment.length - LIST.length)(segment);

const itemsOf = (node: Node, segment: string): readonly unknown[] => {
  const items = node[listName(segment)];
  if (Arr.isArray(items)) {
    return items;
  }
  return [];
};

const leafTexts = (node: Node, segment: string): readonly string[] => {
  const value = node[segment];
  if (Predicate.isString(value)) {
    return [value];
  }
  return [];
};

const textsAt = (node: unknown, segments: readonly string[]): readonly string[] => {
  if (!isRecord(node)) {
    return [];
  }
  return Arr.match(segments, {
    onEmpty: (): readonly string[] => [],
    onNonEmpty: ([segment, ...rest]) => {
      if (Str.endsWith(LIST)(segment)) {
        return pipe(
          itemsOf(node, segment),
          Arr.flatMap((item) => textsAt(item, rest)),
        );
      }
      if (Arr.isReadonlyArrayNonEmpty(rest)) {
        return textsAt(node[segment], rest);
      }
      return leafTexts(node, segment);
    },
  });
};

export const fieldTexts = (input: unknown, paths: readonly string[]): readonly string[] =>
  pipe(
    paths,
    Arr.flatMap((path) => textsAt(input, segmentsOf(path))),
  );

const replacedLeaf = (node: Node, segment: string, supply: readonly string[]): Replaced => {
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
  const replacedItems = (segment: string, rest: readonly string[]): Replaced => {
    if (!Arr.isArray(node[listName(segment)])) {
      return [node, supply];
    }
    const [left, items] = Arr.mapAccum(itemsOf(node, segment), supply, (remaining, item) => {
      const [next, after] = replacedAt(item, rest, remaining);
      return [after, next];
    });
    return [{ ...node, [listName(segment)]: items }, left];
  };
  return Arr.match(segments, {
    onEmpty: (): Replaced => [node, supply],
    onNonEmpty: ([segment, ...rest]): Replaced => {
      if (Str.endsWith(LIST)(segment)) {
        return replacedItems(segment, rest);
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

/** @hime5 plamo-ja.hooks.lib.tool-input.tool-input-translation */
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
