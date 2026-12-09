import { Array as Arr, Boolean as Bool, Option, String as Str, pipe } from "effect";

/** @hime5 mstyle-principles.hooks.lib.principle-files.principle-file */
const PRINCIPLE_FILE = "PRINCIPLE.md";
/** @hime5 mstyle-principles.hooks.lib.principle-files.root-marker */
const ROOT_MARKER = ".git";
/** @hime5 mstyle-principles.hooks.lib.principle-files.separator */
const SEPARATOR = "/";
/** @hime5 mstyle-principles.hooks.lib.principle-files.list-separator */
const LIST_SEPARATOR = "、";
/** @hime5 mstyle-principles.hooks.lib.principle-files.last */
const LAST = 1;

/** @hime5 mstyle-principles.hooks.lib.principle-files.directory */
export interface Directory {
  readonly path: string;
  readonly principle: boolean;
  readonly root: boolean;
}

const segmentsOf = (filePath: string): readonly string[] => Str.split(filePath, SEPARATOR);

const parentOf = (filePath: string): string =>
  pipe(
    segmentsOf(filePath),
    Arr.dropRight(LAST),
    Arr.join(SEPARATOR),
    Option.liftPredicate(Str.isNonEmpty),
    Option.getOrElse(() => SEPARATOR),
  );

const joined = (directory: string, name: string): string =>
  pipe(
    directory,
    Str.endsWith(SEPARATOR),
    Bool.match({
      onTrue: () => `${directory}${name}`,
      onFalse: () => `${directory}${SEPARATOR}${name}`,
    }),
  );

const ancestorsFrom = (directory: string): readonly string[] => [
  directory,
  ...pipe(
    Option.liftPredicate(parentOf(directory), (parent) => parent !== directory),
    Option.map(ancestorsFrom),
    Option.getOrElse((): readonly string[] => []),
  ),
];

export const directoriesOf = (filePath: string): readonly string[] =>
  pipe(
    Option.liftPredicate(filePath, Str.startsWith(SEPARATOR)),
    Option.map((absolute) => ancestorsFrom(parentOf(absolute))),
    Option.getOrElse((): readonly string[] => []),
  );

export const principleIn = (directory: string): string => joined(directory, PRINCIPLE_FILE);

export const rootMarkerIn = (directory: string): string => joined(directory, ROOT_MARKER);

const upToRoot = (directories: readonly Directory[]): readonly Directory[] =>
  pipe(
    Arr.findFirstIndex(directories, (directory) => directory.root),
    Option.map((index) => Arr.take(directories, index + LAST)),
    Option.getOrElse(() => directories),
  );

export const principlesOf = (
  filePath: string,
  directories: readonly Directory[],
): readonly string[] =>
  pipe(
    upToRoot(directories),
    Arr.filter((directory) => directory.principle),
    Arr.map((directory) => principleIn(directory.path)),
    Arr.filter((principle) => principle !== filePath),
  );

export const instruction = (principles: readonly string[]): string =>
  `このファイルに関わる原則が ${Arr.join(principles, LIST_SEPARATOR)} に書かれている。作業を続けたり変更したりする前に、Read で読むこと。`;
