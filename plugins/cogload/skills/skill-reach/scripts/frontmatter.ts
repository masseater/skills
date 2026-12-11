import {
  Array as Arr,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { toString } from "mdast-util-to-string";
import { frontmatter } from "micromark-extension-frontmatter";
import { parse } from "yaml";

/** @hime5 cogload.skill-reach.frontmatter.groups */
export type Groups = Readonly<Record<string, string>>;

/** @hime5 cogload.skill-reach.frontmatter.spaces */
const SPACES = /\s+/gu;
/** @hime5 cogload.skill-reach.frontmatter.lf-length */
const LF_LENGTH = 1;
/** @hime5 cogload.skill-reach.frontmatter.crlf-length */
const CRLF_LENGTH = 2;

const noGroups = (): Groups => ({});

export const headingOf = (line: string): Option.Option<string> =>
  pipe(
    Arr.head(fromMarkdown(line).children),
    Option.filter((node) => node.type === "heading"),
    Option.map((node) => toString(node)),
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

const stripLeadingNewline = (text: string): string => {
  if (Str.startsWith("\r\n")(text)) {
    return Str.slice(CRLF_LENGTH)(text);
  }
  if (Str.startsWith("\n")(text)) {
    return Str.slice(LF_LENGTH)(text);
  }
  return text;
};

export const frontmatterOf = (text: string): Frontmatter => {
  const tree = fromMarkdown(text, {
    extensions: [frontmatter(["yaml"])],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"])],
  });
  return pipe(
    Arr.head(tree.children),
    Option.filter((node) => node.type === "yaml"),
    Option.flatMap((node) =>
      pipe(
        Option.fromUndefinedOr(node.position),
        Option.flatMap((position) => Option.fromUndefinedOr(position.end.offset)),
        Option.map((endOffset): Frontmatter => ({
          fields: fieldsIn(node.value),
          body: stripLeadingNewline(Str.slice(endOffset)(text)),
        })),
      ),
    ),
    Option.getOrElse((): Frontmatter => ({ fields: noGroups(), body: text })),
  );
};
