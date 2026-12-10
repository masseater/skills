import { Option, Predicate, Record as Rec, Schema, String as Str, pipe } from "effect";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { toString } from "mdast-util-to-string";
import { frontmatter } from "micromark-extension-frontmatter";
import { parse } from "yaml";

/** @hime5 cogload.skill-reach.frontmatter.groups */
export type Groups = Readonly<Record<string, string>>;

/** @hime5 cogload.skill-reach.frontmatter.spaces */
const SPACES = /\s+/gu;

const noGroups = (): Groups => ({});

export const headingOf = (line: string): Option.Option<string> => {
  const tree = fromMarkdown(line);
  const first = tree.children[0];
  if (first !== undefined && first.type === "heading") {
    return Option.some(toString(first));
  }
  return Option.none();
};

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

const stripLeadingNewline = (text: string): string => {
  if (Str.startsWith("\r\n")(text)) {
    return Str.slice(2)(text);
  }
  if (Str.startsWith("\n")(text)) {
    return Str.slice(1)(text);
  }
  return text;
};

export const frontmatterOf = (text: string): Frontmatter => {
  const tree = fromMarkdown(text, {
    extensions: [frontmatter(["yaml"])],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"])],
  });
  const first = tree.children[0];
  if (
    first !== undefined &&
    first.type === "yaml" &&
    first.position !== undefined &&
    first.position.end.offset !== undefined
  ) {
    return {
      fields: fieldsIn(first.value),
      body: stripLeadingNewline(Str.slice(first.position.end.offset)(text)),
    };
  }
  return { fields: noGroups(), body: text };
};
