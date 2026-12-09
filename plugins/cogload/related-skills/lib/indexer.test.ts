import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Duration, Effect, FileSystem } from "effect";

import { isIndexing, releaseLock, takeLock } from "./indexer.ts";

/** @hime5 cogload.related-skills.lib.indexer.test.start */
const START = 1000;
/** @hime5 cogload.related-skills.lib.indexer.test.later */
const LATER = 2000;
/** @hime5 cogload.related-skills.lib.indexer.test.stale-minutes */
const STALE_MINUTES = 16;
/** @hime5 cogload.related-skills.lib.indexer.test.stale */
const STALE = START + Duration.toMillis(Duration.minutes(STALE_MINUTES));

layer(nodeServices)("index lock", (it) => {
  it.effect("lets one indexer run at a time and frees a stale lock", () =>
    Effect.gen(function* locks() {
      const fs = yield* FileSystem.FileSystem;
      const directory = yield* fs.makeTempDirectoryScoped({ prefix: "related-lock-" });
      const first = yield* takeLock(directory, START);
      const running = yield* isIndexing(directory, LATER);
      const second = yield* takeLock(directory, LATER);
      const stale = yield* takeLock(directory, STALE);
      yield* releaseLock(directory);
      const released = yield* isIndexing(directory, LATER);

      expect([first, running, second, stale, released]).toStrictEqual([
        true,
        true,
        false,
        true,
        false,
      ]);
    }),
  );
});
