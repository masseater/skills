import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

const FRONTMATTER = /^---\r?\n(?<block>[\s\S]*?)\r?\n---/u;
const FIELD = /^(?<key>[A-Za-z_-]+):\s*(?<value>.*)$/u;
const BLOCK_SCALAR = /^[>|][-+]?$/u;
const CONTINUATION = /^\s+\S/u;
const QUOTES = /^["']|["']$/gu;
const SPACES = /\s+/gu;
const HEADING = /^#{1,6}\s+(?<title>.*)$/u;

export type Groups = Readonly<Record<string, string>>;

export const groupsOf = (pattern: RegExp, text: string): Option.Option<Groups> =>
  pipe(
    Option.fromNullishOr(pattern.exec(text)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
  );

export const groupIn = (groups: Groups, name: string): string =>
  Option.getOrElse(Rec.get(groups, name), () => "");

export const headingOf = (line: string): Option.Option<string> =>
  pipe(
    groupsOf(HEADING, line),
    Option.map((groups) => groupIn(groups, "title")),
  );

interface Parsing {
  readonly key: Option.Option<string>;
  readonly fields: Groups;
}

const continued = (state: Parsing, key: string, line: string): Parsing => {
  const before = groupIn(state.fields, key);
  return { ...state, fields: { ...state.fields, [key]: `${before} ${Str.trim(line)}` } };
};

const appended = (state: Parsing, line: string): Parsing =>
  pipe(
    state.key,
    Option.filter(() => CONTINUATION.test(line)),
    Option.match({
      onNone: () => state,
      onSome: (key) => continued(state, key, line),
    }),
  );

const fieldValue = (raw: string): string => {
  if (BLOCK_SCALAR.test(raw)) {
    return "";
  }
  return raw;
};

const parsedLine = (state: Parsing, line: string): Parsing =>
  Option.match(groupsOf(FIELD, line), {
    onNone: () => appended(state, line),
    onSome: (groups) => {
      const key = groupIn(groups, "key");
      return {
        key: Option.some(key),
        fields: { ...state.fields, [key]: fieldValue(groupIn(groups, "value")) },
      };
    },
  });

const cleaned = (value: string): string =>
  pipe(value, Str.replaceAll(QUOTES, ""), Str.replaceAll(SPACES, " "), Str.trim);

const fieldsIn = (block: string): Groups => {
  const start: Parsing = { key: Option.none(), fields: {} };
  const [done] = pipe(
    Str.split("\n")(block),
    Arr.mapAccum(start, (state, line) => [parsedLine(state, line), line]),
  );
  return pipe(done.fields, Rec.map(cleaned));
};

export const frontmatterOf = (text: string): Groups =>
  pipe(
    groupsOf(FRONTMATTER, text),
    Option.map((groups) => fieldsIn(groupIn(groups, "block"))),
    Option.getOrElse((): Groups => ({})),
  );
