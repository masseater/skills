import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { repositoryWithMod } from "#/mod-fixture.test.support.ts";

import { checkModVendor } from "./mod-vendor.ts";

/** @hime5 skills.mod-vendor-mod-vendor-test.register */
const REGISTER =
  'import { Option } from "./vendor/effect.js";\nexport const register = () => Option.none();\n';
/** @hime5 skills.mod-vendor-mod-vendor-test.vendor */
const VENDOR = "plugins/mod/hooks/vendor";
/** @hime5 skills.mod-vendor-mod-vendor-test.one */
const ONE = 1;

const withEffect = Effect.fn("withEffect")(function* withEffect(register: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* repositoryWithMod(register);
  const effect = yield* fs.realPath(path.join(import.meta.dirname, "../../node_modules/effect"));
  yield* fs.makeDirectory(path.join(root, "node_modules"), { recursive: true });
  yield* fs.symlink(effect, path.join(root, "node_modules/effect"));
  return root;
});

const isFile = Effect.fn("isFile")(function* isFile(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const info = yield* fs.stat(file);
  return info.type === "File";
});

const vendoredFiles = Effect.fn("vendoredFiles")(function* vendoredFiles(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const vendor = path.join(root, VENDOR);
  const entries = yield* fs.readDirectory(vendor, { recursive: true });
  return yield* Effect.filter(entries, (name) => isFile(path.join(vendor, name)), {
    concurrency: 1,
  });
});

const firstMessage = (problems: readonly { readonly message: string }[]): string =>
  pipe(
    Arr.head(problems),
    Option.map(({ message }) => message),
    Option.getOrElse(() => ""),
  );

const vendoredText = Effect.fn("vendoredText")(function* vendoredText(root: string, name: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  return yield* fs.readFileString(path.join(root, VENDOR, name));
});

const vendoredEffect = Effect.fn("vendoredEffect")(function* vendoredEffect(root: string) {
  const entry = yield* vendoredText(root, "effect.js");
  const types = yield* vendoredText(root, "effect.d.ts");
  const option = yield* vendoredText(root, "effect/dist/Option.d.ts");
  return {
    entry: Str.includes("Option")(entry),
    types,
    comments: Str.includes("/**")(option),
    none: Str.includes("export declare const none")(option),
  };
});

/** @hime5 skills.mod-vendor-mod-vendor-test.bundles-once */
const bundlesOnce = Effect.gen(function* bundlesOnce() {
  const root = yield* withEffect(REGISTER);
  const first = yield* checkModVendor(root);

  expect(first).toHaveLength(ONE);
  expect(firstMessage(first)).toContain("rewrote the vendor directory");

  const vendored = yield* vendoredEffect(root);

  expect(vendored).toStrictEqual({
    entry: true,
    types: 'export * as Option from "./effect/dist/Option.js";\n',
    comments: false,
    none: true,
  });

  const second = yield* checkModVendor(root);

  expect(second).toStrictEqual([]);
});

/** @hime5 skills.mod-vendor-mod-vendor-test.removes-stale */
const removesStale = Effect.gen(function* removesStale() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* withEffect(REGISTER);
  yield* checkModVendor(root);
  yield* fs.writeFileString(
    path.join(root, "plugins/mod/hooks/register.ts"),
    "export const register = () => 1;\n",
  );
  const problems = yield* checkModVendor(root);

  expect(problems).toHaveLength(ONE);

  const left = yield* vendoredFiles(root);

  expect(left).toStrictEqual([]);
});

/** @hime5 skills.mod-vendor-mod-vendor-test.store-files */
const STORE_FILES: Readonly<Record<string, string>> = {
  "node_modules/.store/outer@1.0.0/node_modules/outer/package.json":
    '{ "name": "outer", "type": "module", "types": "./index.d.ts", "exports": "./index.js" }\n',
  "node_modules/.store/outer@1.0.0/node_modules/outer/index.d.ts":
    'import type { Inner } from "inner";\n/** Calls inner. */\nexport declare const outer: () => Inner;\n',
  "node_modules/.store/outer@1.0.0/node_modules/outer/index.js":
    'import { inner } from "inner";\nexport const outer = () => inner();\n',
  "node_modules/.store/inner@1.0.0/node_modules/inner/package.json":
    '{ "name": "inner", "type": "module", "types": "./index.d.ts", "exports": "./index.js" }\n',
  "node_modules/.store/inner@1.0.0/node_modules/inner/index.d.ts": "export type Inner = string;\n",
  "node_modules/.store/inner@1.0.0/node_modules/inner/index.js":
    'export const inner = () => "\u200B";\n',
};

const withStoredPackage = Effect.fn("withStoredPackage")(function* withStoredPackage() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* repositoryWithMod(
    'import { outer } from "./vendor/outer.js";\nexport const register = () => outer();\n',
  );
  yield* Effect.forEach(
    Rec.toEntries(STORE_FILES),
    ([name, text]) => {
      const file = path.join(root, name);
      return fs
        .makeDirectory(path.dirname(file), { recursive: true })
        .pipe(Effect.andThen(fs.writeFileString(file, text)));
    },
    { concurrency: 1, discard: true },
  );
  yield* fs.symlink(
    path.join(root, "node_modules/.store/inner@1.0.0/node_modules/inner"),
    path.join(root, "node_modules/.store/outer@1.0.0/node_modules/inner"),
  );
  yield* fs.symlink(
    path.join(root, "node_modules/.store/outer@1.0.0/node_modules/outer"),
    path.join(root, "node_modules/outer"),
  );
  return root;
});

/** @hime5 skills.mod-vendor-mod-vendor-test.names-by-package */
const namesByPackage = Effect.gen(function* namesByPackage() {
  const root = yield* withStoredPackage();
  yield* checkModVendor(root);
  const files = yield* vendoredFiles(root);

  expect(Arr.sort(files, Str.Order)).toStrictEqual([
    "inner/index.d.ts",
    "inner/index.js",
    "outer.d.ts",
    "outer.js",
    "outer/index.d.ts",
    "outer/index.js",
  ]);

  const declaration = yield* vendoredText(root, "outer/index.d.ts");

  expect(declaration).toBe(
    'import type { Inner } from "../inner/index.js";\n\nexport declare const outer: () => Inner;\n',
  );

  const outer = yield* vendoredText(root, "outer/index.js");

  expect(outer).toContain('from "../inner/index.js"');

  const inner = yield* vendoredText(root, "inner/index.js");

  expect(inner).toContain(String.raw`"\u200B"`);
});

/** @hime5 skills.mod-vendor-mod-vendor-test.reports-missing */
const reportsMissing = Effect.gen(function* reportsMissing() {
  const root = yield* repositoryWithMod(REGISTER);
  const problems = yield* checkModVendor(root);

  expect(Str.includes("effect is not installed")(firstMessage(problems))).toBe(true);
});

layer(nodeServices)("checkModVendor", (it) => {
  it.effect("bundles what the mod imports from vendor/effect.js, once", () =>
    Effect.scoped(bundlesOnce),
  );

  it.effect("removes the vendored files once no source imports them", () =>
    Effect.scoped(removesStale),
  );

  it.effect("names a dependency installed outside the package by its own name, in ASCII", () =>
    Effect.scoped(namesByPackage),
  );

  it.effect("reports a package that is not installed", () => Effect.scoped(reportsMissing));
});
