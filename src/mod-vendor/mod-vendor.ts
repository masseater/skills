import {
  Array as Arr,
  Effect,
  FileSystem,
  Number as Num,
  Option,
  Path,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { modsIn } from "#/mods.ts";
import type { Mod } from "#/mods.ts";

import { vendorFiles } from "./vendor-build.ts";
import { importedNames, vendorPackageOf } from "./vendor-imports.ts";

/** @hime5 skills.mod-vendor-mod-vendor.vendor */
const VENDOR = "vendor";
/** @hime5 skills.mod-vendor-mod-vendor.node-modules */
const NODE_MODULES = "node_modules";
/** @hime5 skills.mod-vendor-mod-vendor.source-extensions */
const SOURCE_EXTENSIONS: ReadonlySet<string> = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".mts",
  ".cjs",
  ".cts",
]);
/** @hime5 skills.mod-vendor-mod-vendor.current-dir */
const CURRENT_DIR = "./";
/** @hime5 skills.mod-vendor-mod-vendor.parent-dir */
const PARENT_DIR = "../";
/** @hime5 skills.mod-vendor-mod-vendor.file-limit */
const FILE_LIMIT = 1_048_576;
/** @hime5 skills.mod-vendor-mod-vendor.total-limit */
const TOTAL_LIMIT = 8_388_608;
/** @hime5 skills.mod-vendor-mod-vendor.declaration */
const DECLARATION = ".d.ts";
/** @hime5 skills.mod-vendor-mod-vendor.concurrency */
const CONCURRENCY = 4;
/** @hime5 skills.mod-vendor-mod-vendor.empty */
const EMPTY = "";
/** @hime5 skills.mod-vendor-mod-vendor.separator */
const SEPARATOR = "/";

/**
 * @hime5 skills.mod-vendor-mod-vendor.vendor-problem
 * @internal
 */
export interface VendorProblem {
  readonly vendor: string;
  readonly message: string;
}

/** @hime5 skills.mod-vendor-mod-vendor.files */
type Files = Readonly<Record<string, string>>;
/** @hime5 skills.mod-vendor-mod-vendor.wanted-names */
interface WantedNames {
  readonly names: readonly string[];
  readonly types: readonly string[];
}
/** @hime5 skills.mod-vendor-mod-vendor.wanted */
type Wanted = Readonly<Record<string, WantedNames>>;

/** @hime5 skills.mod-vendor-mod-vendor.vendored-mod */
interface VendoredMod {
  readonly vendor: string;
  readonly sources: readonly string[];
  readonly from: string;
  readonly root: string;
}

const isModSource = (path: Path.Path, file: string): boolean => {
  const parts = Str.split(file, SEPARATOR);
  return (
    Arr.head(parts).pipe(Option.exists((first) => first !== VENDOR)) &&
    !Arr.contains(parts, NODE_MODULES) &&
    SOURCE_EXTENSIONS.has(path.extname(file))
  );
};

const isRelativeSpecifier = (specifier: string): boolean =>
  Str.startsWith(CURRENT_DIR)(specifier) || Str.startsWith(PARENT_DIR)(specifier);

const vendoredOf = Effect.fn("vendoredOf")(function* vendoredOf(root: string, mod: Mod) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const listed = yield* fs
    .readDirectory(mod.directory, { recursive: true })
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  const sources = pipe(
    listed,
    Arr.map((file) => Str.replaceAll(path.sep, SEPARATOR)(file)),
    Arr.filter((file) => isModSource(path, file)),
    Arr.map((file) => path.join(mod.directory, file)),
  );
  return {
    vendor: path.join(mod.directory, VENDOR),
    sources,
    from: mod.plugin,
    root,
  } satisfies VendoredMod;
});

const wantedIn = Effect.fn("wantedIn")(function* wantedIn(mod: VendoredMod, file: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const source = yield* fs.readFileString(file).pipe(Effect.orElseSucceed(() => EMPTY));
  const directory = path.dirname(file);
  const packagesOf = (specifier: string): readonly string[] =>
    vendorPackageOf(mod.vendor, path.join(directory, specifier));
  return pipe(
    importedNames(source),
    Arr.filter(({ specifier }) => isRelativeSpecifier(specifier)),
    Arr.flatMap(({ specifier, names, types }) =>
      pipe(
        packagesOf(specifier),
        Arr.map((name) => [name, { names, types }] as const),
      ),
    ),
  );
});

const wantedOf = Effect.fn("wantedOf")(function* wantedOf(mod: VendoredMod) {
  const found = yield* Effect.forEach(mod.sources, (file) => wantedIn(mod, file), {
    concurrency: CONCURRENCY,
  });
  return pipe(
    Arr.flatten(found),
    Arr.groupBy(([name]) => name),
    Rec.map((entries) => ({
      names: pipe(
        entries,
        Arr.flatMap(([, { names }]) => names),
      ),
      types: pipe(
        entries,
        Arr.flatMap(([, { types }]) => types),
      ),
    })),
  ) satisfies Wanted;
});

const expectedOf = Effect.fn("expectedOf")(function* expectedOf(mod: VendoredMod, wanted: Wanted) {
  const built = yield* Effect.forEach(
    Rec.toEntries(wanted),
    ([name, { names, types }]) =>
      vendorFiles({ name, names, types, from: mod.from, root: mod.root }),
    { concurrency: 1 },
  );
  return pipe(built, Arr.flatMap(Rec.toEntries), Rec.fromEntries) satisfies Files;
});

const currentOf = Effect.fn("currentOf")(function* currentOf(mod: VendoredMod) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fs
    .readDirectory(mod.vendor, { recursive: true })
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  const read = yield* Effect.forEach(
    entries,
    (name) =>
      fs
        .readFileString(path.join(mod.vendor, name))
        .pipe(
          Effect.option,
          Effect.map(
            Option.map((text) => [Str.replaceAll(path.sep, SEPARATOR)(name), text] as const),
          ),
        ),
    { concurrency: CONCURRENCY },
  );
  return Rec.fromEntries(Arr.getSomes(read));
});

const byteLength = (text: string): number => new TextEncoder().encode(text).length;

const fileProblems = (
  mod: VendoredMod,
  sizes: Readonly<Record<string, number>>,
): readonly VendorProblem[] =>
  pipe(
    Rec.toEntries(sizes),
    Arr.filter(([, size]) => size > FILE_LIMIT),
    Arr.map(([name]) => ({
      vendor: mod.vendor,
      message: `${name} is over ${FILE_LIMIT} bytes, and Claude Code does not read a file of a mod that large. Import fewer names from the vendor entry.`,
    })),
  );

const totalProblems = (
  mod: VendoredMod,
  sizes: Readonly<Record<string, number>>,
): readonly VendorProblem[] =>
  pipe(
    sizes,
    Rec.filter((_size, name) => !Str.endsWith(DECLARATION)(name)),
    Rec.values,
    Num.sumAll,
    Option.liftPredicate((total) => total > TOTAL_LIMIT),
    Option.map((total) => ({
      vendor: mod.vendor,
      message: `The vendored JavaScript takes ${total} bytes, over the ${TOTAL_LIMIT} bytes Claude Code loads for one mod.`,
    })),
    Option.toArray,
  );

const sizeProblems = (mod: VendoredMod, expected: Files): readonly VendorProblem[] => {
  const sizes = pipe(expected, Rec.map(byteLength));
  return [...fileProblems(mod, sizes), ...totalProblems(mod, sizes)];
};

const sameFiles = (current: Files, expected: Files): boolean =>
  Rec.size(current) === Rec.size(expected) &&
  pipe(
    Rec.toEntries(expected),
    Arr.every(([name, text]) => Option.contains(Rec.get(current, name), text)),
  );

const rewrite = Effect.fn("rewrite")(function* rewrite(
  mod: VendoredMod,
  current: Files,
  expected: Files,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const stale = pipe(
    Rec.keys(current),
    Arr.filter((name) => !Rec.has(expected, name)),
  );
  yield* Effect.forEach(stale, (name) => fs.remove(path.join(mod.vendor, name)), {
    concurrency: CONCURRENCY,
    discard: true,
  });
  yield* Effect.forEach(
    Rec.toEntries(expected),
    ([name, text]) => {
      const file = path.join(mod.vendor, name);
      return fs
        .makeDirectory(path.dirname(file), { recursive: true })
        .pipe(Effect.andThen(fs.writeFileString(file, text)));
    },
    { concurrency: CONCURRENCY, discard: true },
  );
});

/** @hime5 skills.mod-vendor-mod-vendor.rewritten */
const REWRITTEN =
  "A mod imports packages only as files of its own, so this check bundles the names the mod imports from vendor/<package>.js out of the installed package, unminified. It rewrote the vendor directory; commit the result.";

const syncMod = Effect.fn("syncMod")(function* syncMod(mod: VendoredMod) {
  const wanted = yield* wantedOf(mod);
  const expected = yield* expectedOf(mod, wanted);
  const current = yield* currentOf(mod);
  const sized = sizeProblems(mod, expected);
  if (sameFiles(current, expected)) {
    return sized;
  }
  yield* rewrite(mod, current, expected).pipe(Effect.mapError(({ message }) => message));
  return [{ vendor: mod.vendor, message: REWRITTEN }, ...sized];
});

const failedBundle =
  (mod: VendoredMod) =>
  (detail: string): readonly VendorProblem[] => [
    { vendor: mod.vendor, message: `The vendor directory could not be bundled. ${detail}` },
  ];

const checkMod = Effect.fn("checkMod")(function* checkMod(mod: VendoredMod) {
  return yield* syncMod(mod).pipe(
    Effect.catch((error) => Effect.succeed(failedBundle(mod)(error))),
  );
});

/** @internal */
export const checkModVendor = Effect.fn("checkModVendor")(function* checkModVendor(root: string) {
  const mods = yield* modsIn(root);
  const vendored = yield* Effect.forEach(mods, (mod) => vendoredOf(root, mod), {
    concurrency: CONCURRENCY,
  });
  const found = yield* Effect.forEach(vendored, checkMod, { concurrency: CONCURRENCY });
  return Arr.flatten(found);
});
