import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { build } from "./site.ts";
import { parseSummary } from "./summary.ts";

/** @hime5 cogload.gitbook-pages.site.test.unsafe-links */
const UNSAFE_LINKS = [
  "[x](javascript:alert(1))",
  "[x](JavaScript:alert(1))",
  "[x](vbscript:msgbox)",
  "[x](data:text/html;base64,PHNjcmlwdD4=)",
  "![x](javascript:alert(1))",
];

/** @hime5 cogload.gitbook-pages.site.test.safe-links */
const SAFE_LINKS = [
  "[x](https://example.com/a)",
  "[x](mailto:a@example.com)",
  "[x](tel:+8100000000)",
  "![x](data:image/png;base64,AAAA)",
];

/** @hime5 cogload.gitbook-pages.site.test.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cogload.gitbook-pages.site.test.unsafe-reason */
const UNSAFE_REASON = "only http, https, mailto, tel and image data links";

const fileWritten = Effect.fn("fileWritten")(function* fileWritten(
  dir: string,
  [name, text]: readonly [string, string],
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(dir, name);
  yield* fs.makeDirectory(path.dirname(file), { recursive: true });
  yield* fs.writeFileString(file, text);
});

const written = Effect.fn("written")(function* written(files: Readonly<Record<string, string>>) {
  const fs = yield* FileSystem.FileSystem;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "gitbook-pages-" });
  yield* Effect.forEach(Rec.toEntries(files), (entry) => fileWritten(dir, entry), sequential);
  return dir;
});

const failureOf = Effect.fn("failureOf")(function* failureOf(page: string) {
  const dir = yield* written({ "SUMMARY.md": "* [A](a.md)\n", "a.md": `${page}\n` });
  return yield* build(dir).pipe(
    Effect.as(""),
    Effect.catchTag("DocumentError", (failure) => Effect.succeed(failure.reason)),
  );
});

const mentions = (reason: string, text: string): boolean => Str.includes(text)(reason);

const fileOf = (files: readonly (readonly [string, string])[], name: string): string =>
  pipe(
    files,
    Arr.findFirst(([file]) => file === name),
    Option.map(([, html]) => html),
    Option.getOrElse(() => ""),
  );

/** @hime5 cogload.gitbook-pages.site.test.nested */
const NESTED = 1;
/** @hime5 cogload.gitbook-pages.site.test.leaf */
const LEAF = 0;

/** @hime5 cogload.gitbook-pages.site.test.built-pages */
const builtPages = Effect.gen(function* builtPagesOf() {
  const dir = yield* written({
    "SUMMARY.md": "# Doc\n\n## Start\n\n* [Intro](intro.md)\n  * [Child](sub/child.md)\n",
    "intro.md": "# Intro\n\nSee [child](sub/child.md#part).\n\n## Part\n",
    "sub/child.md": "# Child\n\n## Part\n",
  });
  const built = yield* build(dir);
  const names = pipe(
    built.files,
    Arr.map(([name]) => name),
  );
  return {
    names,
    index: fileOf(built.files, "index.html"),
    child: fileOf(built.files, "sub-child.html"),
  };
});

layer(nodeServices)("build", (test) => {
  test.effect("makes one page per SUMMARY entry, the first as the published page", () =>
    Effect.gen(function* pages() {
      const { names, index, child } = yield* builtPages;

      expect(names).toStrictEqual(["index.html", "sub-child.html"]);
      expect(Str.startsWith("<title>Doc</title>")(index)).toBe(true);
      expect(index).toContain('href="sub-child.html#part"');
      expect(index).toContain('<a href="#part">Part</a>');
      expect(Str.startsWith("<!doctype html>")(child)).toBe(true);
      expect(child).toContain('<a class="pager-prev" href="index.html" rel="prev">');
      expect(child).toContain("<li>Start</li><li>");
    }),
  );
});

layer(nodeServices)("build refusals", (test) => {
  test.effect("refuses unlisted pages, unsafe schemes, outside files and broken escapes", () =>
    Effect.gen(function* refused() {
      const unlisted = yield* failureOf("[b](b.md)");
      const unsafe = yield* Effect.forEach(UNSAFE_LINKS, failureOf, sequential);
      const outside = yield* failureOf("![x](../../../../etc/hostname)");
      const broken = yield* failureOf("[x](b%zz.md)");

      expect(unlisted).toBe("a.md links b.md, which SUMMARY.md does not list");
      expect(
        pipe(
          unsafe,
          Arr.every((reason) => mentions(reason, UNSAFE_REASON)),
        ),
      ).toBe(true);
      expect(mentions(outside, "outside the document folder")).toBe(true);
      expect(mentions(broken, "not a valid link")).toBe(true);
    }),
  );

  test.effect("keeps a link with a safe scheme", () =>
    Effect.gen(function* safe() {
      const reasons = yield* Effect.forEach(SAFE_LINKS, failureOf, sequential);

      expect(
        pipe(
          reasons,
          Arr.every((reason) => reason === ""),
        ),
      ).toBe(true);
    }),
  );

  test.effect("reads nesting from indentation", () =>
    Effect.gen(function* nesting() {
      const summary = yield* parseSummary("# T\n\n* [A](a.md)\n  * [B](b.md)\n* [C](c.md)\n");
      const entries = pipe(
        summary.groups,
        Arr.flatMap((group) => group.entries),
        Arr.map((entry) => [entry.title, entry.children.length]),
      );

      expect(entries).toStrictEqual([
        ["A", NESTED],
        ["C", LEAF],
      ]);
    }),
  );
});
