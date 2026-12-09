import {
  Function as Fn,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { parse } from "yaml";

/** @hime5 cogload.skill-reach.frontmatter.frontmatter-pattern */
const FRONTMATTER = /^---\r?\n(?<block>[\s\S]*?)\r?\n---\r?\n?/u;
/** @hime5 cogload.skill-reach.frontmatter.spaces */
const SPACES = /\s+/gu;
/** @hime5 cogload.skill-reach.frontmatter.heading */
const HEADING = /^#{1,6}\s+(?<title>.*)$/u;

/** @hime5 cogload.skill-reach.frontmatter.groups */
export type Groups = Readonly<Record<string, string>>;

const noGroups = Fn.constant<Groups>({});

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

/** @hime5 cogload.skill-reach.frontmatter.frontmatter */
export interface Frontmatter {
  readonly fields: Groups;
  readonly body: string;
}

const isScalar = (value: unknown): value is string | number | boolean =>
  Predicate.isString(value) || Predicate.isNumber(value) || Predicate.isBoolean(value);

const parsedYaml = Option.liftThrowable((block: string): unknown => parse(block));
const decodeFields = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

const flatText = (value: string | number | boolean): string =>
  Str.trim(Str.replaceAll(SPACES, " ")(String(value)));

const scalarsOf = (record: Readonly<Record<string, unknown>>): Groups =>
  pipe(record, Rec.filter(isScalar), Rec.map(flatText));

const metadataOf = (record: Readonly<Record<string, unknown>>): Groups =>
  pipe(
    Rec.get(record, "metadata"),
    Option.flatMap(decodeFields),
    Option.map(scalarsOf),
    Option.map(Rec.mapKeys((key) => `metadata.${key}`)),
    Option.getOrElse(noGroups),
  );

const fieldsIn = (block: string): Groups =>
  pipe(
    parsedYaml(block),
    Option.flatMap(decodeFields),
    Option.map((record): Groups => ({ ...scalarsOf(record), ...metadataOf(record) })),
    Option.getOrElse(noGroups),
  );

export const frontmatterOf = (text: string): Frontmatter =>
  Option.match(Option.fromNullishOr(FRONTMATTER.exec(text)), {
    onNone: (): Frontmatter => ({ fields: noGroups(), body: text }),
    onSome: ([whole]): Frontmatter => ({
      fields: pipe(
        groupsOf(FRONTMATTER, whole),
        Option.map((groups) => fieldsIn(groupIn(groups, "block"))),
        Option.getOrElse(noGroups),
      ),
      body: Str.slice(whole.length)(text),
    }),
  });
