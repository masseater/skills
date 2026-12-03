import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem } from "effect";

import { readShown, recordShown } from "./state.ts";

layer(nodeServices)("state", (test) => {
  test.effect("remembers shown skills per session", () =>
    Effect.gen(function* remembers() {
      const fs = yield* FileSystem.FileSystem;
      const directory = yield* fs.makeTempDirectoryScoped({ prefix: "radar-state-" });
      const before = yield* readShown(directory, "s/1");
      yield* recordShown(directory, "s/1", new Set(["db"]));
      const after = yield* readShown(directory, "s/1");
      const other = yield* readShown(directory, "other");

      expect([before, after, other]).toStrictEqual([new Set(), new Set(["db"]), new Set()]);
    }),
  );
});
