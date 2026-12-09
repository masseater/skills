import {
  Array as Arr,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

/** @hime5 cc-jev-teacher.hooks-lib-transcript-entry.fields */
export type Fields = Readonly<Record<string, unknown>>;

const decodeJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));
const EMPTY: Fields = {};

export const fieldsOf = (value: unknown): Fields =>
  pipe(
    Option.liftPredicate(value, Predicate.isObject),
    Option.filter((object): object is Fields => !Arr.isArray(object)),
    Option.getOrElse(() => EMPTY),
  );

export const stringOf = (fields: Fields, key: string): string =>
  pipe(
    Rec.get(fields, key),
    Option.filter(Predicate.isString),
    Option.getOrElse(() => ""),
  );

export const flagOf = (fields: Fields, key: string): boolean =>
  Option.contains(Rec.get(fields, key), true);

export const objectOf = (fields: Fields, key: string): Fields =>
  pipe(
    Rec.get(fields, key),
    Option.map(fieldsOf),
    Option.getOrElse(() => EMPTY),
  );

export const entryOf = (line: string): Option.Option<Fields> =>
  pipe(
    Option.liftPredicate(line, Str.isNonEmpty),
    Option.flatMap(decodeJson),
    Option.filter(Predicate.isObject),
    Option.map(fieldsOf),
  );

export const blocksOf = (content: unknown): readonly Fields[] => {
  if (Predicate.isString(content)) {
    return [{ type: "text", text: content }];
  }
  if (!Arr.isArray(content)) {
    return [];
  }
  return pipe(content, Arr.map(fieldsOf));
};

export const contentOf = (entry: Fields): unknown =>
  Option.getOrElse(Rec.get(objectOf(entry, "message"), "content"), () => []);

export const textOf = (content: unknown): string =>
  pipe(
    blocksOf(content),
    Arr.filter((block) => stringOf(block, "type") === "text"),
    Arr.map((block) => stringOf(block, "text")),
    Arr.join("\n"),
  );

/** @hime5 cc-jev-teacher.hooks-lib-transcript-entry.not-prompt */
const NOT_PROMPT = ["<", "Stop hook feedback"];

export const promptOf = (entry: Fields): Option.Option<string> => {
  const isUserPrompt =
    stringOf(entry, "type") === "user" &&
    !flagOf(entry, "isMeta") &&
    !flagOf(entry, "isCompactSummary") &&
    stringOf(objectOf(entry, "message"), "role") === "user";
  const prompt = Str.trim(textOf(contentOf(entry)));
  return pipe(
    Option.liftPredicate(prompt, Str.isNonEmpty),
    Option.filter(() => isUserPrompt),
    Option.filter(() =>
      pipe(
        NOT_PROMPT,
        Arr.every((prefix) => !Str.startsWith(prefix)(prompt)),
      ),
    ),
  );
};
