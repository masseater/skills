import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { inventory } from "#/jevgrep/inventory.ts";
import { renderResult } from "#/jevgrep/render.ts";
import { NONE, TestServices, fakeEvaluator, repository } from "#/jevgrep/retrieve.test.support.ts";
import { retrieve } from "#/jevgrep/retrieve.ts";

layer(TestServices)("retrieve", (it) => {
  it.effect("returns the file that implements the behavior with its parsed source", () =>
    Effect.gen(function* found() {
      const reader = yield* repository();
      const evaluator = yield* fakeEvaluator();
      const result = yield* retrieve(reader, "How are events recorded?", evaluator);
      const paths = pipe(
        result.files,
        Arr.map((file) => file.path),
      );
      expect([
        result.status,
        Arr.contains(paths, "src/events.py"),
        Arr.contains(paths, "src/colors.ts"),
      ]).toStrictEqual(["complete", true, false]);
      expect(renderResult(result)).toContain("def record_event(event):");
    }).pipe(Effect.scoped),
  );

  it.effect("counts the files a search may read without asking the model", () =>
    Effect.gen(function* counted() {
      const reader = yield* repository();
      const evaluator = yield* fakeEvaluator();
      const result = yield* inventory(reader);
      const requests = yield* evaluator.requests;
      expect([result.status, requests]).toStrictEqual(["complete", NONE]);
    }).pipe(Effect.scoped),
  );
});
