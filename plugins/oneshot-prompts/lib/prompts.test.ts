import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { Array as Arr, Effect, Exit, Order, pipe } from "effect";

import { findPrompt, idOf, levelOf, loadPrompts } from "./prompts.ts";

/** @hime5 oneshot-prompts.lib.prompts.test.clear-brief */
const CLEAR_BRIEF = 3;
/** @hime5 oneshot-prompts.lib.prompts.test.level-count */
const LEVEL_COUNT = 4;

describe("levelOf", () => {
  it("reads the level from the directory prefix of the id, and 0 without one", () => {
    expect(levelOf("l3-clear-brief/ec-site")).toBe(CLEAR_BRIEF);
    expect(levelOf("misc/ec-site")).toBe(levelOf("other/blog"));
  });
});

describe("idOf", () => {
  it("joins the path with slashes and drops the extension", () => {
    expect(idOf(String.raw`l1-hands-off\ec-site.txt`, "\\")).toBe("l1-hands-off/ec-site");
  });
});

layer(nodeServices)("loadPrompts", (test) => {
  test.effect("reads every prompt sorted by id, one or more at each of the four levels", () =>
    Effect.gen(function* reads() {
      const prompts = yield* loadPrompts();
      const levels = pipe(
        prompts,
        Arr.map((prompt) => prompt.level),
        Arr.dedupe,
      );

      expect(levels).toHaveLength(LEVEL_COUNT);

      const ids = pipe(
        prompts,
        Arr.map((prompt) => prompt.id),
      );

      expect(ids).toStrictEqual(pipe(ids, Arr.sortBy(Order.String)));
    }),
  );

  test.effect("refuses an id that is not a prompt", () =>
    Effect.gen(function* refuses() {
      const prompts = yield* loadPrompts();
      const exit = yield* Effect.exit(findPrompt(prompts, "../../.claude-plugin/plugin.json"));

      expect(Exit.isFailure(exit)).toBe(true);
    }),
  );
});
