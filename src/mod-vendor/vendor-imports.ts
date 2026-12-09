import { Array as Arr, Option, Order, Predicate, String as Str, pipe } from "effect";

/** @hime5 skills.mod-vendor-vendor-imports.import-declaration */
const IMPORT_DECLARATION =
  /import\s+(?<kind>type\s+)?\{(?<names>[^}]*)\}\s*from\s*["'](?<specifier>[^"']+)["']/gu;
/** @hime5 skills.mod-vendor-vendor-imports.type-prefix */
const TYPE_PREFIX = /^type\s+/u;
/** @hime5 skills.mod-vendor-vendor-imports.alias */
const ALIAS = /\s+as\s+\S+$/u;
/** @hime5 skills.mod-vendor-vendor-imports.vendor-file */
const VENDOR_FILE = /^(?<name>[\w.-]+)\.js$/u;
/** @hime5 skills.mod-vendor-vendor-imports.separator */
const SEPARATOR = "/";

/** @hime5 skills.mod-vendor-vendor-imports.imported-names */
export interface ImportedNames {
  readonly specifier: string;
  readonly names: readonly string[];
}

const valueNames = (list: string): readonly string[] =>
  pipe(
    Str.split(list, ","),
    Arr.map(Str.trim),
    Arr.filter((name) => Str.isNonEmpty(name) && !TYPE_PREFIX.test(name)),
    Arr.map(Str.replace(ALIAS, "")),
  );

const declarationOf = (match: RegExpMatchArray): Option.Option<ImportedNames> =>
  pipe(
    Option.fromNullishOr(match.groups),
    Option.filter((groups) => !Predicate.isString(groups["kind"])),
    Option.flatMap((groups) =>
      Option.all({
        specifier: Option.fromNullishOr(groups["specifier"]),
        list: Option.fromNullishOr(groups["names"]),
      }),
    ),
    Option.map(({ specifier, list }) => ({ specifier, names: valueNames(list) })),
  );

/** @internal */
export const importedNames = (source: string): readonly ImportedNames[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(IMPORT_DECLARATION)(source)),
    Arr.map(declarationOf),
    Arr.getSomes,
    Arr.filter(({ names }) => Arr.isReadonlyArrayNonEmpty(names)),
  );

const nameIn = (rest: string): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(VENDOR_FILE.exec(rest)),
    Option.flatMapNullishOr(({ groups }) => groups),
    Option.flatMapNullishOr((groups) => groups["name"]),
  );

/** @internal */
export const vendorPackageOf = (vendor: string, file: string): readonly string[] =>
  pipe(
    file,
    Option.liftPredicate(Str.startsWith(`${vendor}${SEPARATOR}`)),
    Option.map(Str.slice(vendor.length + SEPARATOR.length)),
    Option.flatMap(nameIn),
    Option.toArray,
  );

/** @internal */
export const entrySource = (name: string, names: readonly string[]): string => {
  const sorted = pipe(Arr.sort(Arr.dedupe(names), Order.String), Arr.join(", "));
  return `export { ${sorted} } from "${name}";\n`;
};
