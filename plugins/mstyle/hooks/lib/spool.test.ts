import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem } from "effect";

import { append, dropSent, readSpool, spoolPath } from "./spool.ts";

/** @hime5 mstyle.hooks.lib.spool.test.first */
const FIRST = { count: 1 };
/** @hime5 mstyle.hooks.lib.spool.test.second */
const SECOND = { count: 2 };

const sendTwice = Effect.fn("sendTwice")(function* sendTwice(session: string) {
  yield* append(session, FIRST);
  const sent = yield* readSpool(session);
  yield* append(session, SECOND);
  yield* dropSent(session, sent);
  const kept = yield* readSpool(session);
  yield* dropSent(session, kept);
  const emptied = yield* readSpool(session);
  return [kept, emptied] as const;
});

layer(nodeServices)("spool", (test) => {
  test.effect("drops only what was sent and keeps what arrived while sending", () =>
    Effect.gen(function* drops() {
      const fs = yield* FileSystem.FileSystem;
      const session = `test-spool-${process.pid}`;
      const result = yield* sendTwice(session);
      const file = yield* spoolPath(session);
      yield* fs.remove(file);

      expect(result).toStrictEqual(['{"count":2}\n', ""]);
    }),
  );
});
