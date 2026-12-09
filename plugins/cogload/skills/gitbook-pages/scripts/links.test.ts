import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import type { Path } from "effect";
import { Array as Arr, Effect, pipe } from "effect";

import type { DocumentError } from "./links.ts";
import { EXTERNAL_LINK, resolveInside, safeLink } from "./links.ts";

/** @hime5 cogload.gitbook-pages.links.test.sequential */
const sequential = { concurrency: 1 } as const;

const refused = (
  effect: Effect.Effect<string, DocumentError, Path.Path>,
): Effect.Effect<string, never, Path.Path> =>
  effect.pipe(
    Effect.as(""),
    Effect.catchTag("DocumentError", (failure) => Effect.succeed(failure.reason)),
  );

const allRefused = (reasons: readonly string[]): boolean =>
  pipe(
    reasons,
    Arr.every((reason) => reason !== ""),
  );

layer(nodeServices)("links", (test) => {
  test.effect("refuses a scheme that can run script and keeps the rest", () =>
    Effect.gen(function* schemes() {
      const unsafe = yield* Effect.forEach(
        ["vbscript:x", "data:text/html;base64,AAAA", "file:///etc/passwd"],
        (href) => refused(safeLink(href, "a.md")),
        sequential,
      );
      const safe = yield* Effect.forEach(
        [
          "https://example.com",
          "mailto:a@example.com",
          "tel:+810000",
          "data:image/png;base64,AAAA",
          "img/a.png",
          "#part",
          "/a",
        ],
        (href) => refused(safeLink(href, "a.md")),
        sequential,
      );

      expect(allRefused(unsafe)).toBe(true);
      expect(
        pipe(
          safe,
          Arr.every((reason) => reason === ""),
        ),
      ).toBe(true);
    }),
  );

  test.effect("joins a path under the folder and refuses one outside it", () =>
    Effect.gen(function* inside() {
      const joined = yield* resolveInside("sub", "../img/a.png", "sub/a.md");
      const outside = yield* Effect.forEach(
        ["../x.png", "../../etc/hostname", "a/../../x"],
        (target) => refused(resolveInside("", target, "a.md")),
        sequential,
      );

      expect(joined).toBe("img/a.png");
      expect(allRefused(outside)).toBe(true);
      expect([EXTERNAL_LINK.test("https://a"), EXTERNAL_LINK.test("a/b:c.png")]).toStrictEqual([
        true,
        false,
      ]);
    }),
  );
});
