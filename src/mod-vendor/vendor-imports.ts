import { Array as Arr, Option, Order, String as Str, pipe } from "effect";
import { parseSync } from "rolldown/utils";

/** @hime5 skills.mod-vendor-vendor-imports.vendor-extension */
const VENDOR_EXTENSION = ".js";
/** @hime5 skills.mod-vendor-vendor-imports.separator */
const SEPARATOR = "/";
/** @hime5 skills.mod-vendor-vendor-imports.virtual-file */
const VIRTUAL_FILE = "mod-vendor-input.tsx";

/** @hime5 skills.mod-vendor-vendor-imports.imported-names */
export interface ImportedNames {
  readonly specifier: string;
  readonly names: readonly string[];
}

/** @internal */
export const importedNames = (source: string): readonly ImportedNames[] => {
  const { program } = parseSync(VIRTUAL_FILE, source);
  const results: ImportedNames[] = [];
  for (const statement of program.body) {
    if (statement.type !== "ImportDeclaration" || statement.importKind === "type") {
      continue;
    }
    const names: string[] = [];
    for (const specifier of statement.specifiers) {
      if (specifier.type === "ImportSpecifier" && specifier.importKind !== "type") {
        names.push(
          specifier.imported.type === "Identifier"
            ? specifier.imported.name
            : specifier.imported.value,
        );
      }
    }
    if (Arr.isReadonlyArrayNonEmpty(names)) {
      results.push({ specifier: statement.source.value, names });
    }
  }
  return results;
};

const nameIn = (rest: string): Option.Option<string> =>
  pipe(
    rest,
    Option.liftPredicate(
      (value) => !Str.includes(SEPARATOR)(value) && Str.endsWith(VENDOR_EXTENSION)(value),
    ),
    Option.map(Str.slice(0, -VENDOR_EXTENSION.length)),
    Option.filter(Str.isNonEmpty),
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
