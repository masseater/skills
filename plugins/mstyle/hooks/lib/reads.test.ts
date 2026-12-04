import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Effect } from "effect";

import { NOTHING_READ, loadReads, mergeReads, readsChanged, saveReads } from "./reads.ts";

describe("mergeReads", () => {
  it("keeps what was read before and adds what is read now", () => {
    expect(
      mergeReads({ style: true, usecase: false }, { style: false, usecase: true }),
    ).toStrictEqual({ style: true, usecase: true });
  });
});

describe("readsChanged", () => {
  it("is true only when a new read is recorded", () => {
    expect(readsChanged(NOTHING_READ, { style: true, usecase: false })).toBe(true);
    expect(readsChanged(NOTHING_READ, NOTHING_READ)).toBe(false);
  });
});

layer(nodeServices)("reads of a session", (test) => {
  test.effect("remembers a read by session id and starts empty for another session", () =>
    Effect.gen(function* remembers() {
      const session = "reads-test-session";
      yield* saveReads(session, { style: true, usecase: false });

      const saved = yield* loadReads(session);
      const other = yield* loadReads(`${session}-other`);

      expect(saved).toStrictEqual({ style: true, usecase: false });
      expect(other).toStrictEqual(NOTHING_READ);
    }),
  );
});
