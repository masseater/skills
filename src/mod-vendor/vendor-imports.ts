import { Array as Arr, Option, Order, String as Str, pipe } from "effect";
import { parseSync as parseAst } from "rolldown/utils";

/** @hime5 skills.mod-vendor-vendor-imports.vendor-extension */
const VENDOR_EXTENSION = ".js";
/** @hime5 skills.mod-vendor-vendor-imports.separator */
const SEPARATOR = "/";
/** @hime5 skills.mod-vendor-vendor-imports.virtual-file */
const VIRTUAL_FILE = "mod-vendor-input.tsx";
/** @hime5 skills.mod-vendor-vendor-imports.start */
const START = 0;

/** @hime5 skills.mod-vendor-vendor-imports.imported-names */
export interface ImportedNames {
  readonly specifier: string;
  readonly names: readonly string[];
}

type AstStatement = ReturnType<typeof parseAst>["program"]["body"][number];
type AstImportDeclaration = Extract<AstStatement, { readonly type: "ImportDeclaration" }>;
type AstImportSpecifier = AstImportDeclaration["specifiers"][number];

const valueNamesOf = (specifier: AstImportSpecifier): readonly string[] => {
  if (specifier.type !== "ImportSpecifier" || specifier.importKind === "type") {
    return [];
  }
  if (specifier.imported.type === "Identifier") {
    return [specifier.imported.name];
  }
  return [specifier.imported.value];
};

const declarationNames = (statement: AstStatement): readonly ImportedNames[] => {
  if (statement.type !== "ImportDeclaration" || statement.importKind === "type") {
    return [];
  }
  const names = pipe(statement.specifiers, Arr.flatMap(valueNamesOf));
  if (!Arr.isReadonlyArrayNonEmpty(names)) {
    return [];
  }
  return [{ specifier: statement.source.value, names }];
};

/** @internal */
export const importedNames = (source: string): readonly ImportedNames[] => {
  const { program } = parseAst(VIRTUAL_FILE, source);
  return pipe(program.body, Arr.flatMap(declarationNames));
};

const nameIn = (rest: string): Option.Option<string> =>
  pipe(
    rest,
    Option.liftPredicate(
      (value) => !Str.includes(SEPARATOR)(value) && Str.endsWith(VENDOR_EXTENSION)(value),
    ),
    Option.map(Str.slice(START, -VENDOR_EXTENSION.length)),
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
