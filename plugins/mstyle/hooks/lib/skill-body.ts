import { Option, String as Str, pipe } from "effect";

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/u;
const NEXT = 1;
const ARGUMENTS_LINE = /\n\nARGUMENTS: [^\n]*\s*$/u;
const PLUGIN_SKILL = /^(?<root>.+)\/skills\/[^/]+$/u;
const GENERATION = /(?<folder>\/plugins\/synced\/[^/]+\/[^/]+?)~g\d+(?=\/)/u;
const SKILL_DIR = `\${CLAUDE_SKILL_DIR}`;
const PLUGIN_ROOT = `\${CLAUDE_PLUGIN_ROOT}`;

export const BASE_PREFIX = "Base directory for this skill: ";

export interface Delivered {
  readonly dir: string;
  readonly body: string;
}

const pluginRootOf = (dir: string): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(PLUGIN_SKILL.exec(dir)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups["root"])),
  );

type Rewrite = (text: string) => string;

const withRoot =
  (dir: string, replace: (root: string) => Rewrite): Rewrite =>
  (text: string): string =>
    pipe(
      pluginRootOf(dir),
      Option.match({ onNone: () => text, onSome: (root) => replace(root)(text) }),
      Str.trim,
    );

export const keyOf = (dir: string): string => Str.replace(GENERATION, "$<folder>")(dir);

export const portable = (text: string, dir: string): string =>
  pipe(
    text,
    Str.replaceAll(dir, SKILL_DIR),
    withRoot(dir, (root) => Str.replaceAll(root, PLUGIN_ROOT)),
  );

export const rendered = (file: string, dir: string): string =>
  pipe(
    file,
    Str.replace(FRONTMATTER, ""),
    Str.replaceAll(SKILL_DIR, dir),
    withRoot(dir, (root) => Str.replaceAll(PLUGIN_ROOT, root)),
  );

export const deliveredOf = (content: string): Option.Option<Delivered> => {
  if (!Str.startsWith(BASE_PREFIX)(content)) {
    return Option.none();
  }
  return pipe(
    Str.indexOf("\n")(content),
    Option.map((end): Delivered => ({
      dir: pipe(content, Str.slice(BASE_PREFIX.length, end), Str.trim),
      body: pipe(content, Str.slice(end + NEXT), Str.replace(ARGUMENTS_LINE, ""), Str.trim),
    })),
  );
};
