import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Effect, FileSystem, Layer } from "effect";
import { Digest } from "effect/crypto";

import { MISSING } from "./principles-present.ts";
import { INSTRUCTION, entrySkillFile, readEntry, startOutput } from "./session-start.ts";

/** @hime5 mstyle.hooks.lib.session-start.test.test-services */
const TestServices = Layer.mergeAll(nodeServices, Digest.layerWebCrypto);

layer(TestServices)("readEntry", (test) => {
  test.effect("tells the agent to read the entry skill instead of injecting its body", () =>
    Effect.gen(function* instructs() {
      const fs = yield* FileSystem.FileSystem;
      const file = yield* entrySkillFile();
      const exists = yield* fs.exists(file);
      const { context, sha } = yield* readEntry(file);

      expect([exists, context]).toStrictEqual([true, INSTRUCTION]);
      expect(sha).toMatch(/^[0-9a-f]{12}$/u);
    }),
  );
});

/** @hime5 mstyle.hooks.lib.session-start.test.entry */
const ENTRY = { context: "本文", sha: "000000000000" };

describe("startOutput", () => {
  it("adds the instruction", () => {
    expect(startOutput(true, ENTRY)).toStrictEqual({
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: "本文" },
    });
  });

  it("warns the owner and the agent when the principles are missing", () => {
    expect(startOutput(false, ENTRY)).toStrictEqual({
      systemMessage: MISSING,
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MISSING },
    });
  });
});
