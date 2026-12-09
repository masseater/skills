import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, layer } from "@effect/vitest";
import { Effect } from "effect";

import { findings } from "./install-deps.test.support.ts";

/** @hime5 mstyle.hooks.install-deps.test.none */
const NONE = 0;

layer(nodeServices)("command hooks and MCP servers of the plugins", (it) => {
  describe("in a session where the plugin has no node_modules and Node.js is 22", () => {
    it.effect("start through hooks/install-deps.sh", () =>
      Effect.gen(function* launched() {
        const found = yield* findings;

        expect(found.hooks).toBeGreaterThan(NONE);
        expect(found.direct).toStrictEqual([]);
      }),
    );

    it.effect("ship the install-deps.sh of mstyle unchanged", () =>
      Effect.gen(function* sameLauncher() {
        const found = yield* findings;

        expect(found.differing).toStrictEqual([]);
      }),
    );

    it.effect("import no #/ subpath on the way from the hook", () =>
      Effect.gen(function* noSlashSubpath() {
        const found = yield* findings;

        expect(found.entries).toBeGreaterThan(NONE);
        expect(found.subpaths).toStrictEqual([]);
      }),
    );
  });
});
