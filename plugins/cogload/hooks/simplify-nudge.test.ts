import type { On } from "claude-code";
import { expect, test } from "claude-code/testing";
import type { Engine as TestEngine } from "claude-code/testing";

import { awaited, runTest } from "./kit.test.support.ts";
import { SIMPLIFY } from "./simplify-nudge.ts";
import { Effect } from "./vendor/effect.js";

const STOP = { stop_hook_active: false };
const STOP_AGAIN = { stop_hook_active: true };

const quietSession = (on: On): void => {
  on("command.list", () => ({ value: [] }));
  on("tool.call", () => ({ result: {} }));
  on("classic.Stop", () => ({}));
  on("session.messages", () => ({ value: [] }));
};

test("a turn that edited a file is sent back to run /simplify once", (engine: TestEngine, on: On) => {
  quietSession(on);

  return runTest(
    Effect.gen(function* editedOnce() {
      yield* awaited(() =>
        engine.tool.call({ tool: "Edit", file_path: "/r/a.ts", old_string: "a", new_string: "b" }),
      );
      const first = yield* awaited(() => engine.classic.Stop(STOP));

      expect(first.block).toContain(SIMPLIFY);

      yield* awaited(() => engine.tool.call({ tool: "Write", file_path: "/r/a.ts", content: "b" }));
      const second = yield* awaited(() => engine.classic.Stop(STOP_AGAIN));

      expect(second.block).toBeUndefined();

      const later = yield* awaited(() => engine.classic.Stop(STOP));

      expect(later.block).toBeUndefined();
    }),
  );
});

test("a turn that only read files is not sent back", (engine: TestEngine, on: On) => {
  quietSession(on);

  return runTest(
    Effect.gen(function* readOnly() {
      yield* awaited(() => engine.tool.call({ tool: "Read", file_path: "/r/a.ts" }));
      const stop = yield* awaited(() => engine.classic.Stop(STOP));

      expect(stop.block).toBeUndefined();
    }),
  );
});
