import { Array as Arr, Option, String as Str, pipe } from "effect";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { frontmatter } from "micromark-extension-frontmatter";

/** @hime5 mstyle.hooks.lib.skill-body.next */
const NEXT = 1;
/** @hime5 mstyle.hooks.lib.skill-body.start-index */
const START_INDEX = 0;
/** @hime5 mstyle.hooks.lib.skill-body.folder-offset */
const FOLDER_OFFSET = 3;
/** @hime5 mstyle.hooks.lib.skill-body.crlf */
const CRLF = "\r\n";
/** @hime5 mstyle.hooks.lib.skill-body.lf */
const LF = "\n";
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

const stripTrailingSlashes = (value: string): string => {
  let current = value;
  while (current.length > NEXT && Str.endsWith("/")(current)) {
    current = Str.slice(START_INDEX, current.length - NEXT)(current);
  }
  return current;
};

const posixDirname = (filePath: string): string => {
  const trimmed = stripTrailingSlashes(filePath);
  if (trimmed === "/") {
    return "/";
  }
  return pipe(
    Str.lastIndexOf("/")(trimmed),
    Option.map((slash) => {
      if (slash === START_INDEX) {
        return "/";
      }
      return stripTrailingSlashes(Str.slice(START_INDEX, slash)(trimmed));
    }),
    Option.getOrElse(() => "."),
  );
};

export const posixBasename = (filePath: string): string => {
  const parts = pipe(filePath, Str.split("/"), Arr.filter(Str.isNonEmpty));
  return pipe(
    Arr.last(parts),
    Option.getOrElse(() => {
      if (Str.includes("/")(filePath)) {
        return "/";
      }
      return "";
    }),
  );
};

const isDigits = (text: string): boolean =>
  Str.isNonEmpty(text) &&
  pipe(
    Arr.fromIterable(text),
    Arr.every((char) => char >= "0" && char <= "9"),
  );

export const stripGeneration = (folder: string): string =>
  pipe(
    Str.lastIndexOf(GENERATION_MARKER)(folder),
    Option.filter((index) => isDigits(Str.slice(index + GENERATION_MARKER.length)(folder))),
    Option.map((index) => Str.slice(START_INDEX, index)(folder)),
    Option.getOrElse(() => folder),
  );

const stripLeadingNewline = (text: string): string => {
  if (Str.startsWith(CRLF)(text)) {
    return Str.slice(CRLF.length)(text);
  }
  if (Str.startsWith(LF)(text)) {
    return Str.slice(LF.length)(text);
  }
  return text;
};

const yamlEndOffset = (file: string): Option.Option<number> => {
  const options = {
    extensions: [frontmatter(["yaml"])],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"])],
  };
  const first = Option.fromNullishOr(fromMarkdown(file, options).children.at(START_INDEX));
  if (Option.isNone(first) || first.value.type !== "yaml") {
    return Option.none();
  }
  return Option.fromNullishOr(first.value.position).pipe(
    Option.flatMap((position) => Option.fromNullishOr(position.end.offset)),
  );
};

const stripFrontmatter = (file: string): string =>
  Option.match(yamlEndOffset(file), {
    onNone: () => file,
    onSome: (offset) => stripLeadingNewline(Str.slice(offset)(file)),
  });

const stripArgumentsLine = (body: string): string => {
  const trimmed = Str.trimEnd(body);
  return pipe(
    Str.lastIndexOf(ARGUMENTS_PREFIX)(trimmed),
    Option.filter(
      (index) => !Str.includes("\n")(Str.slice(index + ARGUMENTS_PREFIX.length)(trimmed)),
    ),
    Option.map((index) => Str.slice(START_INDEX, index)(trimmed)),
    Option.getOrElse(() => body),
  );
};

const pluginRootOf = (dir: string): Option.Option<string> => {
  const parent = posixDirname(dir);
  if (posixBasename(parent) !== "skills") {
    return Option.none();
  }
  const root = posixDirname(parent);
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
  for (let index = 0; index + FOLDER_OFFSET < segments.length; index += NEXT) {
    if (segments[index] === "plugins" && segments[index + NEXT] === "synced") {
      const folderIndex = index + FOLDER_OFFSET;
      const folder = Arr.get(segments, folderIndex);
      if (Option.isSome(folder) && folderIndex + NEXT < segments.length) {
        const stripped = stripGeneration(folder.value);
        if (stripped !== folder.value) {
          return Arr.join(
            [
              ...segments.slice(START_INDEX, folderIndex),
              stripped,
              ...segments.slice(folderIndex + NEXT),
            ],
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
