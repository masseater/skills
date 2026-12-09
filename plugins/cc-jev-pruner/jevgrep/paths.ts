import { Array as Arr, Option, String as Str, pipe } from "effect";

import { choose } from "#hooks/index.ts";

/** @hime5 cc-jev-pruner.jevgrep-paths.none */
const NONE = 0;

export const baseName = (path: string): string =>
  pipe(
    Str.split("/")(path),
    Arr.last,
    Option.getOrElse(() => path),
  );

export const extensionOf = (path: string): string => {
  const name = baseName(path);
  const dot = Str.lastIndexOf(".")(name);
  return pipe(
    dot,
    Option.filter((index) => index > NONE),
    Option.match({ onNone: () => "", onSome: (index) => Str.slice(index)(name) }),
  );
};

export const joined = (directory: string, name: string): string =>
  choose(Str.isEmpty(directory), name, `${directory}/${name}`);
