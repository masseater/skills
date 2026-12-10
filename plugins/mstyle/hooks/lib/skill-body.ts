import { posix } from "node:path";

import { Array as Arr, Option, String as Str, pipe } from "effect";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { frontmatter } from "micromark-extension-frontmatter";

/** @hime5 mstyle.hooks.lib.skill-body.next */
const NEXT = 1;
/** @hime5 mstyle.hooks.lib.skill-body.arguments-prefix */
const ARGUMENTS_PREFIX = "\n\nARGUMENTS: ";
/** @hime5 mstyle.hooks.lib.skill-body.generation-marker */
const GENERATION_MARKER = "~g";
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

const isDigits = (text: string): boolean =>
  Str.isNonEmpty(text) && Arr.every(Arr.fromIterable(text), (char) => char >= "0" && char <= "9");

export const stripGeneration = (folder: string): string =>
  pipe(
    Str.lastIndexOf(GENERATION_MARKER)(folder),
    Option.filter((index) => isDigits(Str.slice(index + GENERATION_MARKER.length)(folder))),
    Option.map((index) => Str.slice(0, index)(folder)),
    Option.getOrElse(() => folder),
  );

const stripFrontmatter = (file: string): string => {
  const tree = fromMarkdown(file, {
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
    const rest = Str.slice(first.position.end.offset)(file);
    if (Str.startsWith("\r\n")(rest)) {
      return Str.slice(2)(rest);
    }
    if (Str.startsWith("\n")(rest)) {
      return Str.slice(1)(rest);
    }
    return rest;
  }
  return file;
};

const stripArgumentsLine = (body: string): string => {
  const trimmed = Str.trimEnd(body);
  return pipe(
    Str.lastIndexOf(ARGUMENTS_PREFIX)(trimmed),
    Option.filter(
      (index) => !Str.includes("\n")(Str.slice(index + ARGUMENTS_PREFIX.length)(trimmed)),
    ),
    Option.map((index) => Str.slice(0, index)(trimmed)),
    Option.getOrElse(() => body),
  );
};

const pluginRootOf = (dir: string): Option.Option<string> => {
  const parent = posix.dirname(dir);
  if (posix.basename(parent) !== "skills") {
    return Option.none();
  }
  const root = posix.dirname(parent);
  return Option.liftPredicate(
    root,
    (value) => Str.isNonEmpty(value) && value !== "." && value !== "/",
  );
};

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

export const keyOf = (dir: string): string => {
  const segments = Str.split("/")(dir);
  for (let index = 0; index + 3 < segments.length; index += 1) {
    if (segments[index] === "plugins" && segments[index + 1] === "synced") {
      const folderIndex = index + 3;
      const folder = segments[folderIndex];
      if (folder !== undefined && folderIndex + 1 < segments.length) {
        const stripped = stripGeneration(folder);
        if (stripped !== folder) {
          return Arr.join(
            [...segments.slice(0, folderIndex), stripped, ...segments.slice(folderIndex + 1)],
            "/",
          );
        }
      }
    }
  }
  return dir;
};

export const portable = (text: string, dir: string): string =>
  pipe(
    text,
    Str.replaceAll(dir, SKILL_DIR),
    withRoot(dir, (root) => Str.replaceAll(root, PLUGIN_ROOT)),
  );

export const rendered = (file: string, dir: string): string =>
  pipe(
    file,
    stripFrontmatter,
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
      body: pipe(content, Str.slice(end + NEXT), stripArgumentsLine, Str.trim),
    })),
  );
};
