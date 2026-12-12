import type { On } from "claude-code";
import { expect, test } from "claude-code/testing";
import type { Engine as TestEngine } from "claude-code/testing";

import { REVIEW_SKILL } from "./artifact-review.js";
import { awaited, commandOf, runTest } from "./kit.test.support.js";
import { Array as Arr, Effect, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.artifact-review.test.stop */
const STOP = { stop_hook_active: false };
/** @hime5 cogload.hooks.artifact-review.test.stop-again */
const STOP_AGAIN = { stop_hook_active: true };
/** @hime5 cogload.hooks.artifact-review.test.page */
const PAGE = { tool: "Artifact", file_path: "/s/page.html" } as const;
/** @hime5 cogload.hooks.artifact-review.test.asset-upload */
const ASSET_UPLOAD = {
  tool: "Artifact",
  url: "https://claude.ai/artifact/x",
  file_path: "/s/a.png",
  asset: true,
} as const;

const quietSession = (on: On, commands: readonly string[]): void => {
  on("command.list", () => ({
    value: pipe(
      commands,
      Arr.map((name) => commandOf(name)),
    ),
  }));
  on("tool.call", () => ({ result: {} }));
  on("classic.Stop", () => ({}));
  on("session.messages", () => ({ value: [] }));
};

test("a turn that published an Artifact page is sent back to review its copy once", (engine: TestEngine, on: On) => {
  quietSession(on, [`some-plugin:${REVIEW_SKILL}`]);

  return runTest(
    Effect.gen(function* publishedOnce() {
      yield* awaited(() => engine.tool.call(PAGE));
      const first = yield* awaited(() => engine.classic.Stop(STOP));

      expect(first.block).toContain(REVIEW_SKILL);

      yield* awaited(() => engine.tool.call(PAGE));
      const second = yield* awaited(() => engine.classic.Stop(STOP_AGAIN));

      expect(second.block).toBeUndefined();

      const later = yield* awaited(() => engine.classic.Stop(STOP));

      expect(later.block).toBeUndefined();
    }),
  );
});

test("reading, listing or uploading an asset does not ask for a review", (engine: TestEngine, on: On) => {
  quietSession(on, [REVIEW_SKILL]);

  return runTest(
    Effect.gen(function* assetCalls() {
      yield* awaited(() =>
        engine.tool.call({ tool: "Artifact", action: "read", url: "https://claude.ai/artifact/x" }),
      );
      yield* awaited(() => engine.tool.call({ tool: "Artifact", action: "list" }));
      yield* awaited(() => engine.tool.call(ASSET_UPLOAD));
      const stop = yield* awaited(() => engine.classic.Stop(STOP));

      expect(stop.block).toBeUndefined();
    }),
  );
});

test("a turn passes where the skill is not installed", (engine: TestEngine, on: On) => {
  quietSession(on, []);

  return runTest(
    Effect.gen(function* notInstalled() {
      yield* awaited(() => engine.tool.call(PAGE));
      const stop = yield* awaited(() => engine.classic.Stop(STOP));

      expect(stop.block).toBeUndefined();
    }),
  );
});
