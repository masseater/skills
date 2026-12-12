import { Array as Arr, Option, Order, String as Str, pipe } from "effect";
import { parseSync as parseAst } from "rolldown/utils";

/** @hime5 skills.mod-vendor-vendor-imports.vendor-extension */
const VENDOR_EXTENSION = ".js";
/** @hime5 skills.mod-vendor-vendor-imports.separator */
const SEPARATOR = "/";
/** @hime5 skills.mod-vendor-vendor-imports.scope */
const SCOPE = "@";
/** @hime5 skills.mod-vendor-vendor-imports.scope-directory */
const SCOPE_DIRECTORY = "_";
/** @hime5 skills.mod-vendor-vendor-imports.virtual-file */
const VIRTUAL_FILE = "mod-vendor-input.tsx";
/** @hime5 skills.mod-vendor-vendor-imports.start */
const START = 0;

/** @hime5 skills.mod-vendor-vendor-imports.imported-names */
export interface ImportedNames {
  readonly specifier: string;
  readonly names: readonly string[];
  readonly types: readonly string[];
}

type AstStatement = ReturnType<typeof parseAst>["program"]["body"][number];
type AstImportDeclaration = Extract<AstStatement, { readonly type: "ImportDeclaration" }>;
type AstImportSpecifier = AstImportDeclaration["specifiers"][number];
type AstExportDeclaration = Extract<AstStatement, { readonly type: "ExportNamedDeclaration" }>;
type AstExportSpecifier = AstExportDeclaration["specifiers"][number];
type AstName = AstExportSpecifier["local"];

/** @hime5 skills.mod-vendor-vendor-imports.named */
interface Named {
  readonly name: string;
  readonly isType: boolean;
}

const nameOf = (name: AstName): string => {
  if (name.type === "Identifier") {
    return name.name;
  }
  return name.value;
};

const importedOf = (specifier: AstImportSpecifier, isType: boolean): readonly Named[] => {
  if (specifier.type !== "ImportSpecifier") {
    return [];
  }
  return [{ name: nameOf(specifier.imported), isType: isType || specifier.importKind === "type" }];
};

const exportedOf = (specifier: AstExportSpecifier, isType: boolean): Named => ({
  name: nameOf(specifier.local),
  isType: isType || specifier.exportKind === "type",
});

const namedOf = (statement: AstStatement): Option.Option<readonly [string, readonly Named[]]> => {
  if (statement.type === "ImportDeclaration") {
    const isType = statement.importKind === "type";
    return Option.some([
      statement.source.value,
      pipe(
        statement.specifiers,
        Arr.flatMap((specifier) => importedOf(specifier, isType)),
      ),
    ]);
  }
  if (statement.type === "ExportNamedDeclaration" && statement.source !== null) {
    const isType = statement.exportKind === "type";
    return Option.some([
      statement.source.value,
      pipe(
        statement.specifiers,
        Arr.map((specifier) => exportedOf(specifier, isType)),
      ),
    ]);
  }
  return Option.none();
};

const namesWhere = (named: readonly Named[], isType: boolean): readonly string[] =>
  pipe(
    named,
    Arr.filter((entry) => entry.isType === isType),
    Arr.map(({ name }) => name),
  );

const declarationNames = (statement: AstStatement): readonly ImportedNames[] =>
  pipe(
    namedOf(statement),
    Option.filter(([, named]) => Arr.isReadonlyArrayNonEmpty(named)),
    Option.map(([specifier, named]) => ({
      specifier,
      names: namesWhere(named, false),
      types: namesWhere(named, true),
    })),
    Option.toArray,
  );

/** @internal */
export const importedNames = (source: string): readonly ImportedNames[] => {
  const { program } = parseAst(VIRTUAL_FILE, source);
  return pipe(program.body, Arr.flatMap(declarationNames));
};

const isPackagePath = (rest: string): boolean =>
  Str.startsWith(SCOPE_DIRECTORY)(rest) || !Str.includes(SEPARATOR)(rest);

const packageOf = (path: string): string => {
  if (Str.startsWith(SCOPE_DIRECTORY)(path)) {
    return `${SCOPE}${Str.slice(SCOPE_DIRECTORY.length)(path)}`;
  }
  return path;
};

const nameIn = (rest: string): Option.Option<string> =>
  pipe(
    rest,
    Option.liftPredicate((value) => isPackagePath(value) && Str.endsWith(VENDOR_EXTENSION)(value)),
    Option.map(Str.slice(START, -VENDOR_EXTENSION.length)),
    Option.filter(Str.isNonEmpty),
    Option.map(packageOf),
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
