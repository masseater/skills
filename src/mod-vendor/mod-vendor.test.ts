import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Option, Path, String as Str, pipe } from "effect";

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

/** @hime5 skills.mod-vendor-mod-vendor-test.bundles-once */
const bundlesOnce = Effect.gen(function* bundlesOnce() {
  const root = yield* withEffect(REGISTER);
  const first = yield* checkModVendor(root);

  expect(first).toHaveLength(ONE);
  expect(firstMessage(first)).toContain("rewrote the vendor directory");

  const entry = yield* vendoredText(root, "effect.js");
  const types = yield* vendoredText(root, "effect.d.ts");

  expect(entry).toContain("Option");
  expect(types).toBe('export * from "effect";\n');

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

  it.effect("reports a package that is not installed", () => Effect.scoped(reportsMissing));
});
