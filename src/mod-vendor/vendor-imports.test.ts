import { Array as Arr } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { entrySource, importedNames, vendorPackageOf } from "./vendor-imports.ts";

describe("importedNames", () => {
  it("lists the value and type names of each import declaration and re-export", () => {
    const source = Arr.join(
      [
        'import type { Register } from "claude-code";',
        'import { Effect, Option as O, type Schema } from "./vendor/effect.js";',
        "import {",
        "  Array,",
        '} from "../vendor/effect.js";',
        'export type { Kit } from "./vendor/@scope/kit/sub.js";',
      ],
      "\n",
    );

    expect(importedNames(source)).toStrictEqual([
      { specifier: "claude-code", names: [], types: ["Register"] },
      { specifier: "./vendor/effect.js", names: ["Effect", "Option"], types: ["Schema"] },
      { specifier: "../vendor/effect.js", names: ["Array"], types: [] },
      { specifier: "./vendor/@scope/kit/sub.js", names: [], types: ["Kit"] },
    ]);
  });
});

describe("vendorPackageOf", () => {
  it("names the package of a file directly in the vendor directory", () => {
    expect(vendorPackageOf("/p/hooks/vendor", "/p/hooks/vendor/effect.js")).toStrictEqual([
      "effect",
    ]);
    expect(vendorPackageOf("/p/hooks/vendor", "/p/hooks/lib/effect.js")).toStrictEqual([]);
    expect(
      vendorPackageOf("/p/hooks/vendor", "/p/hooks/vendor/effect/dist/Array.js"),
    ).toStrictEqual([]);
    expect(vendorPackageOf("/p/hooks/vendor", "/p/hooks/vendor/@scope/kit/sub.js")).toStrictEqual([
      "@scope/kit/sub",
    ]);
  });
});

describe("entrySource", () => {
  it("re-exports the sorted names once each", () => {
    expect(entrySource("effect", ["Option", "Effect", "Option"])).toBe(
      'export { Effect, Option } from "effect";\n',
    );
  });
});
