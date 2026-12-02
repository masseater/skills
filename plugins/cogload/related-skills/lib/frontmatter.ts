import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

const FRONTMATTER = /^---\r?\n(?<head>[\s\S]*?)\r?\n---\r?\n?/u;
const FIELD = /^(?<key>[A-Za-z_-]+):\s*(?<value>.*)$/u;
const BLOCK_SCALAR = /^[>|][-+]?$/u;
const CONTINUATION = /^\s+\S/u;
const QUOTED = /^(?<quote>["'])(?<inner>[\s\S]*)\k<quote>$/u;
const LINE_BREAK = /\r?\n/u;

interface Parsing {
  readonly key: Option.Option<string>;
  readonly fields: Readonly<Record<string, string>>;
}

const groupsOf = (pattern: RegExp, text: string): Option.Option<Record<string, string>> =>
  pipe(
    Option.fromNullishOr(pattern.exec(text)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
  );

const valueOf = (raw: string): string => {
  if (BLOCK_SCALAR.test(raw)) {
    return "";
  }
  return raw;
};

const continued = (state: Parsing, line: string): Parsing =>
  pipe(
    state.key,
    Option.filter(() => CONTINUATION.test(line)),
    Option.match({
      onNone: () => state,
      onSome: (key) => {
        const before = pipe(
          Rec.get(state.fields, key),
          Option.getOrElse(() => ""),
        );
        const value = Str.trim(`${before} ${Str.trim(line)}`);
        return { ...state, fields: { ...state.fields, [key]: value } };
      },
    }),
  );

const parsed = (state: Parsing, line: string): Parsing =>
  Option.match(groupsOf(FIELD, line), {
    onNone: () => continued(state, line),
    onSome: (groups) => {
      const key = groups["key"] ?? "";
      return {
        key: Option.some(key),
        fields: { ...state.fields, [key]: valueOf(groups["value"] ?? "") },
      };
    },
  });

const unquoted = (value: string): string =>
  pipe(
    groupsOf(QUOTED, value),
    Option.map((groups) => groups["inner"] ?? ""),
    Option.getOrElse(() => value),
  );

export interface Frontmatter {
  readonly fields: Readonly<Record<string, string>>;
  readonly body: string;
}

const fieldsIn = (head: string): Readonly<Record<string, string>> => {
  const start: Parsing = { key: Option.none(), fields: {} };
  const [done] = pipe(
    Str.split(LINE_BREAK)(head),
    Arr.mapAccum(start, (state, line) => [parsed(state, line), line]),
  );
  return pipe(done.fields, Rec.map(unquoted));
};

export const frontmatterOf = (text: string): Frontmatter =>
  pipe(
    Option.fromNullishOr(FRONTMATTER.exec(text)),
    Option.match({
      onNone: (): Frontmatter => ({ fields: {}, body: text }),
      onSome: (found): Frontmatter => {
        const [whole] = found;
        const head = pipe(
          groupsOf(FRONTMATTER, whole),
          Option.flatMap((groups) => Rec.get(groups, "head")),
          Option.getOrElse(() => ""),
        );
        return { fields: fieldsIn(head), body: Str.slice(whole.length)(text) };
      },
    }),
  );
