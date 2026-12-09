import { Option, String as Str, pipe } from "effect";

/** @hime5 mstyle.hooks.lib.skill-body.frontmatter */
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/u;
/** @hime5 mstyle.hooks.lib.skill-body.next */
const NEXT = 1;
/** @hime5 mstyle.hooks.lib.skill-body.arguments-line */
const ARGUMENTS_LINE = /\n\nARGUMENTS: [^\n]*\s*$/u;
/** @hime5 mstyle.hooks.lib.skill-body.plugin-skill */
const PLUGIN_SKILL = /^(?<root>.+)\/skills\/[^/]+$/u;
/** @hime5 mstyle.hooks.lib.skill-body.generation */
const GENERATION = /(?<folder>\/plugins\/synced\/[^/]+\/[^/]+?)~g\d+(?=\/)/u;
/** @hime5 mstyle.hooks.lib.skill-body.skill-dir */
const SKILL_DIR = `\${CLAUDE_SKILL_DIR}`;
/** @hime5 mstyle.hooks.lib.skill-body.plugin-root */
const PLUGIN_ROOT = `\${CLAUDE_PLUGIN_ROOT}`;

/** @hime5 mstyle.hooks.lib.skill-body.base-prefix */
export const BASE_PREFIX = "Base directory for this skill: ";

/** @hime5 mstyle.hooks.lib.skill-body.delivered */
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

/** @hime5 mstyle.hooks.lib.skill-body.rewrite */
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
