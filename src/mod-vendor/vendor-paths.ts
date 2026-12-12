import { Array as Arr, Option, String as Str, pipe } from "effect";
import { ResolverFactory } from "oxc-resolver";
import { basename, dirname, relative } from "pathe";

/** @hime5 skills.mod-vendor-vendor-paths.node-modules */
const NODE_MODULES = "node_modules";
/** @hime5 skills.mod-vendor-vendor-paths.separator */
const SEPARATOR = "/";
/** @hime5 skills.mod-vendor-vendor-paths.declaration */
const DECLARATION = ".d.ts";
/** @hime5 skills.mod-vendor-vendor-paths.current-dir */
const CURRENT_DIR = "./";
/** @hime5 skills.mod-vendor-vendor-paths.parent-dir */
const PARENT_DIR = "../";
/** @hime5 skills.mod-vendor-vendor-paths.start */
const START = 0;
/** @hime5 skills.mod-vendor-vendor-paths.scope */
const SCOPE = "@";
/** @hime5 skills.mod-vendor-vendor-paths.scope-directory */
const SCOPE_DIRECTORY = "_";

/** @hime5 skills.mod-vendor-vendor-paths.declaration-pair */
interface DeclarationPair {
  readonly declaration: string;
  readonly runtime: string;
}

/** @hime5 skills.mod-vendor-vendor-paths.declaration-pairs */
const DECLARATION_PAIRS: readonly DeclarationPair[] = [
  { declaration: DECLARATION, runtime: ".js" },
  { declaration: ".d.mts", runtime: ".mjs" },
  { declaration: ".d.cts", runtime: ".cjs" },
];

/** @hime5 skills.mod-vendor-vendor-paths.resolver */
const resolver = new ResolverFactory({
  conditionNames: ["types", "import", "default"],
  extensions: [DECLARATION, ".d.mts", ".d.cts", ".ts"],
  extensionAlias: {
    ".js": [DECLARATION, ".js"],
    ".mjs": [".d.mts", ".mjs"],
    ".cjs": [".d.cts", ".cjs"],
    ".ts": [DECLARATION, ".ts"],
  },
  mainFields: ["types", "typings", "module", "main"],
});

const pairOf = (file: string, side: keyof DeclarationPair): Option.Option<DeclarationPair> =>
  Arr.findFirst(DECLARATION_PAIRS, (pair) => Str.endsWith(pair[side])(file));

const swapped = (file: string, from: string, to: string): string =>
  `${Str.slice(START, -from.length)(file)}${to}`;

const siblingDeclaration = (file: string, pair: DeclarationPair): Option.Option<string> => {
  const name = swapped(basename(file), pair.runtime, pair.declaration);
  return Option.fromNullishOr(resolver.sync(dirname(file), `${CURRENT_DIR}${name}`).path);
};

const declarationOf = (file: string): Option.Option<string> => {
  if (Option.isSome(pairOf(file, "declaration"))) {
    return Option.some(file);
  }
  return pipe(
    pairOf(file, "runtime"),
    Option.flatMap((pair) => siblingDeclaration(file, pair)),
  );
};

/** @internal */
export const resolvedFrom = (directory: string, specifier: string): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(resolver.sync(directory, specifier).path),
    Option.flatMap(declarationOf),
  );

/** @internal */
export const vendorPathOf = (name: string): string => {
  if (Str.startsWith(SCOPE)(name)) {
    return `${SCOPE_DIRECTORY}${Str.slice(SCOPE.length)(name)}`;
  }
  return name;
};

/** @internal */
export const vendoredName = (file: string): string =>
  pipe(
    Str.split(file, SEPARATOR),
    Arr.reverse,
    Arr.takeWhile((part) => part !== NODE_MODULES),
    Arr.reverse,
    Arr.join(SEPARATOR),
    vendorPathOf,
  );

const runtimeName = (name: string): string =>
  pipe(
    pairOf(name, "declaration"),
    Option.match({
      onNone: () => name,
      onSome: (pair) => swapped(name, pair.declaration, pair.runtime),
    }),
  );

/** @internal */
export const relativeSpecifier = (from: string, to: string): string => {
  const path = relative(dirname(from), runtimeName(to));
  if (Str.startsWith(PARENT_DIR)(path)) {
    return path;
  }
  return `${CURRENT_DIR}${path}`;
};
