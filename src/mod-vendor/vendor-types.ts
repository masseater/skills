import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";
import { dirname } from "pathe";
import { parseSync as parseAst } from "rolldown/utils";

import { relativeSpecifier, resolvedFrom, vendorPathOf, vendoredName } from "./vendor-paths.ts";

/** @hime5 skills.mod-vendor-vendor-types.declaration */
const DECLARATION = ".d.ts";
/** @hime5 skills.mod-vendor-vendor-types.start */
const START = 0;
/** @hime5 skills.mod-vendor-vendor-types.directive */
const DIRECTIVE = "/ <reference";
/** @hime5 skills.mod-vendor-vendor-types.quote */
const QUOTE = 1;
/** @hime5 skills.mod-vendor-vendor-types.sourced */
const SOURCED: ReadonlySet<string> = new Set([
  "ImportDeclaration",
  "ExportNamedDeclaration",
  "ExportAllDeclaration",
  "TSImportType",
]);
/** @hime5 skills.mod-vendor-vendor-types.external-reference */
const EXTERNAL_REFERENCE = "TSExternalModuleReference";

/** @hime5 skills.mod-vendor-vendor-types.reference */
interface Reference {
  readonly literal: Literal;
  readonly target: string;
}

/** @hime5 skills.mod-vendor-vendor-types.declaration-file */
interface DeclarationFile {
  readonly file: string;
  readonly text: string;
  readonly references: readonly Reference[];
  readonly comments: readonly Edit[];
}

/** @hime5 skills.mod-vendor-vendor-types.edit */
interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** @hime5 skills.mod-vendor-vendor-types.entry-export */
interface EntryExport {
  readonly line: string;
  readonly target: string;
  readonly exported: readonly string[];
}

type AstStatement = ReturnType<typeof parseAst>["program"]["body"][number];
type AstImport = Extract<AstStatement, { readonly type: "ImportDeclaration" }>;
type Literal = Pick<AstImport["source"], "value" | "start" | "end">;

/** @hime5 skills.mod-vendor-vendor-types.export-name */
type ExportName =
  | { readonly type: "Identifier"; readonly name: string }
  | { readonly value: string };

const isNode = (value: unknown): value is Readonly<Record<string, unknown>> =>
  Predicate.isObject(value) && !Arr.isArray(value);

const literalOf = (value: unknown): Option.Option<Literal> =>
  pipe(
    Option.liftPredicate(value, isNode),
    Option.filter(
      (node) =>
        node["type"] === "Literal" &&
        Predicate.isString(node["value"]) &&
        Predicate.isNumber(node["start"]) &&
        Predicate.isNumber(node["end"]),
    ),
    Option.map((node) => ({
      value: String(node["value"]),
      start: Number(node["start"]),
      end: Number(node["end"]),
    })),
  );

const ownLiterals = (node: Readonly<Record<string, unknown>>): readonly Literal[] => {
  const type = String(node["type"]);
  if (SOURCED.has(type)) {
    return Option.toArray(literalOf(node["source"]));
  }
  if (type === EXTERNAL_REFERENCE) {
    return Option.toArray(literalOf(node["expression"]));
  }
  return [];
};

const literalsIn = (value: unknown): readonly Literal[] => {
  if (Arr.isArray(value)) {
    return pipe(value, Arr.flatMap(literalsIn));
  }
  if (!isNode(value)) {
    return [];
  }
  const children = pipe(Rec.values(value), Arr.flatMap(literalsIn));
  return [...ownLiterals(value), ...children];
};

type AstComment = ReturnType<typeof parseAst>["comments"][number];

const isDirective = (comment: AstComment): boolean =>
  comment.type === "Line" && Str.startsWith(DIRECTIVE)(comment.value);

const parsed = (file: string, text: string): Omit<DeclarationFile, "file" | "text"> => {
  const { program, comments } = parseAst(file, text);
  const references = pipe(
    literalsIn(program.body),
    Arr.flatMap((literal) =>
      pipe(
        resolvedFrom(dirname(file), literal.value),
        Option.map((target) => ({ literal, target })),
        Option.toArray,
      ),
    ),
  );
  const removed = pipe(
    comments,
    Arr.filter((comment) => !isDirective(comment)),
    Arr.map(({ start, end }) => ({ start, end, text: "" })),
  );
  return { references, comments: removed };
};

const readDeclaration = Effect.fn("readDeclaration")(function* readDeclaration(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(file).pipe(Effect.mapError(({ message }) => message));
  return { file, text, ...parsed(file, text) } satisfies DeclarationFile;
});

const targetsOf = (declarations: readonly DeclarationFile[]): readonly string[] =>
  pipe(
    declarations,
    Arr.flatMap(({ references }) => references),
    Arr.map(({ target }) => target),
    Arr.dedupe,
  );

const closureOf = Effect.fn("closureOf")(function* closureOf(start: readonly string[]) {
  const seen = new Map<string, DeclarationFile>();
  let pending = Arr.dedupe(start);
  while (Arr.isReadonlyArrayNonEmpty(pending)) {
    const read = yield* Effect.forEach(pending, readDeclaration, { concurrency: "unbounded" });
    for (const declaration of read) {
      seen.set(declaration.file, declaration);
    }
    pending = pipe(
      targetsOf(read),
      Arr.filter((file) => !seen.has(file)),
    );
  }
  return Arr.fromIterable(seen.values());
});

/** @hime5 skills.mod-vendor-vendor-types.by-start */
const BY_START = Order.mapInput(Order.Number, ({ start }: Edit) => start);

const specifierEdit = (from: string, { literal, target }: Reference): Edit => ({
  start: literal.start + QUOTE,
  end: literal.end - QUOTE,
  text: relativeSpecifier(from, vendoredName(target)),
});

const rewritten = (declaration: DeclarationFile): string => {
  const from = vendoredName(declaration.file);
  const specifiers = pipe(
    declaration.references,
    Arr.map((reference) => specifierEdit(from, reference)),
  );
  const ordered: readonly Edit[] = Arr.sortBy(BY_START)([...specifiers, ...declaration.comments]);
  const { text } = declaration;
  const [rest, pieces] = pipe(
    ordered,
    Arr.mapAccum(START, (kept, edit) => [
      edit.end,
      `${Str.slice(kept, edit.start)(text)}${edit.text}`,
    ]),
  );
  return `${Arr.join(pieces, "")}${Str.slice(rest)(text)}`;
};

const nameOf = (exported: ExportName): string => {
  if ("name" in exported) {
    return exported.name;
  }
  return exported.value;
};

const exportedNamesOf = (statement: AstStatement): readonly string[] => {
  if (statement.type === "ExportAllDeclaration") {
    return pipe(Option.fromNullishOr(statement.exported), Option.map(nameOf), Option.toArray);
  }
  if (statement.type === "ExportNamedDeclaration") {
    return pipe(
      statement.specifiers,
      Arr.map(({ exported }) => nameOf(exported)),
    );
  }
  return [];
};

const sourceOf = (statement: AstStatement): Option.Option<Literal> => {
  if (statement.type === "ExportAllDeclaration" || statement.type === "ExportNamedDeclaration") {
    return literalOf(statement.source);
  }
  return Option.none();
};

const lineOf = (
  statement: AstStatement,
  exported: readonly string[],
  specifier: string,
): string => {
  if (statement.type === "ExportAllDeclaration") {
    return `export * as ${Arr.join(exported, "")} from "${specifier}";\n`;
  }
  return `export { ${Arr.join(exported, ", ")} } from "${specifier}";\n`;
};

/** @hime5 skills.mod-vendor-vendor-types.entry */
interface Entry {
  readonly declaration: DeclarationFile;
  readonly name: string;
}

const entryExportOf =
  (entry: Entry, names: ReadonlySet<string>) =>
  (statement: AstStatement): readonly EntryExport[] => {
    const exported = pipe(
      exportedNamesOf(statement),
      Arr.filter((name) => names.has(name)),
    );
    return pipe(
      sourceOf(statement),
      Option.filter(() => Arr.isReadonlyArrayNonEmpty(exported)),
      Option.flatMap((literal) => resolvedFrom(dirname(entry.declaration.file), literal.value)),
      Option.map((target) => ({
        line: lineOf(statement, exported, relativeSpecifier(entry.name, vendoredName(target))),
        target,
        exported,
      })),
      Option.toArray,
    );
  };

const coversAll = (exports: readonly EntryExport[], names: readonly string[]): boolean => {
  const covered = new Set(
    pipe(
      exports,
      Arr.flatMap(({ exported }) => exported),
    ),
  );
  return pipe(
    names,
    Arr.every((name) => covered.has(name)),
  );
};

const narrowedEntry = (
  entry: Entry,
  names: readonly string[],
): Option.Option<readonly EntryExport[]> => {
  const { program } = parseAst(entry.declaration.file, entry.declaration.text);
  const exportOf = entryExportOf(entry, new Set(names));
  const exports = pipe(program.body, Arr.flatMap(exportOf));
  return Option.liftPredicate(exports, (found) => coversAll(found, names));
};

const entryTextOf = (entry: Entry, narrowed: Option.Option<readonly EntryExport[]>): string =>
  Option.match(narrowed, {
    onNone: () =>
      `export * from "${relativeSpecifier(entry.name, vendoredName(entry.declaration.file))}";\n`,
    onSome: (exports) =>
      pipe(
        exports,
        Arr.map(({ line }) => line),
        Arr.join(""),
      ),
  });

/** @internal */
export const declarationFiles = Effect.fn("declarationFiles")(function* declarationFiles(
  name: string,
  names: readonly string[],
  from: string,
) {
  const found = resolvedFrom(from, name);
  if (Option.isNone(found)) {
    return [];
  }
  const declaration = yield* readDeclaration(found.value);
  const entry: Entry = { declaration, name: `${vendorPathOf(name)}${DECLARATION}` };
  const narrowed = narrowedEntry(entry, names);
  const starts = Option.match(narrowed, {
    onNone: () => [declaration.file],
    onSome: Arr.map(({ target }) => target),
  });
  const closure = yield* closureOf(starts);
  const files = pipe(
    closure,
    Arr.map((file) => [vendoredName(file.file), rewritten(file)] as const),
  );
  return [[entry.name, entryTextOf(entry, narrowed)] as const, ...files];
});
