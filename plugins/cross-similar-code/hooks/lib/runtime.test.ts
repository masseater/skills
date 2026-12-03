import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Effect, FileSystem, Option } from "effect";

import { FALLOW_VERSION, MODEL_READY, fallowBin, withInstallLock } from "./runtime.ts";

describe("fallowBin", () => {
  it("sits under a directory named after the pinned version", () => {
    expect(fallowBin("/cache/x")).toBe(
      `/cache/x/fallow-${FALLOW_VERSION}/node_modules/.bin/fallow`,
    );
  });
});

describe("MODEL_READY", () => {
  it("reads the Ready line of fallow similar-code status", () => {
    expect(MODEL_READY.test("Similar-code local provider\n  Ready: yes\n")).toBe(true);
    expect(MODEL_READY.test("Similar-code local provider\n  Ready: no\n")).toBe(false);
  });
});

layer(nodeServices)("withInstallLock", (test) => {
  test.effect("lets one installer run at a time and frees the lock when it ends", () =>
    Effect.gen(function* oneAtATime() {
      const fs = yield* FileSystem.FileSystem;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "cross-similar-code-" });
      const nested = yield* withInstallLock(root, withInstallLock(root, Effect.succeed("inner")));

      expect(nested).toStrictEqual(Option.some(Option.none()));

      const again = yield* withInstallLock(root, Effect.succeed("again"));

      expect(again).toStrictEqual(Option.some("again"));
    }).pipe(Effect.scoped),
  );
});
