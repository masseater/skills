import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Option, Path, Record as Rec, pipe } from "effect";

import { readDeck } from "./deck.ts";
import { render } from "./render.ts";

/** @hime5 cogload.gitbook-slides.deck.test.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 cogload.gitbook-slides.deck.test.first */
const FIRST = 0;
/** @hime5 cogload.gitbook-slides.deck.test.second */
const SECOND = 1;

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

const deckDir = Effect.fn("deckDir")(function* deckDir(files: Readonly<Record<string, string>>) {
  const fs = yield* FileSystem.FileSystem;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "gitbook-slides-test-" });
  yield* Effect.forEach(Rec.toEntries(files), (entry) => fileWritten(dir, entry), sequential);
  return dir;
});

const read = Effect.fn("read")(function* read(files: Readonly<Record<string, string>>) {
  const dir = yield* deckDir(files);
  return yield* readDeck(dir);
});

const refusal = Effect.fn("refusal")(function* refusal(files: Readonly<Record<string, string>>) {
  const dir = yield* deckDir(files);
  return yield* readDeck(dir).pipe(
    Effect.as(""),
    Effect.catchTag("DocumentError", (failure) => Effect.succeed(failure.reason)),
  );
});

const bodyAt = (slides: readonly { readonly body: string }[], index: number): string =>
  pipe(
    Arr.get(slides, index),
    Option.map((slide) => slide.body),
    Option.getOrElse(() => ""),
  );

layer(nodeServices)("readDeck", (test) => {
  test.effect("keeps the order and groups of SUMMARY.md and splits off the notes", () =>
    Effect.gen(function* order() {
      const deck = yield* read({
        "SUMMARY.md": "# Deck\n\n* [Cover](a.html)\n\n## Part\n\n* [Body](b.html)\n",
        "a.html": '<section class="cover"><h1>A</h1></section>',
        "b.html": '<section><p>B</p><aside class="notes"><p>say B</p></aside></section>',
      });

      expect(
        pipe(
          deck.slides,
          Arr.map(({ title, group, className, notes }) => ({ title, group, className, notes })),
        ),
      ).toStrictEqual([
        { title: "Cover", group: Option.none(), className: "cover", notes: "" },
        { title: "Body", group: Option.some("Part"), className: "", notes: "<p>say B</p>" },
      ]);
      expect(bodyAt(deck.slides, SECOND)).toBe("<p>B</p>");
    }),
  );
});

layer(nodeServices)("readDeck assets", (test) => {
  test.effect("puts an image into the HTML and keeps an https link as it is", () =>
    Effect.gen(function* images() {
      const deck = yield* read({
        "SUMMARY.md": "* [One](one.html)\n",
        "one.html":
          '<section><img src="img/dot.svg" alt=""><a href="https://example.com/">x</a></section>',
        "img/dot.svg": '<svg xmlns="http://www.w3.org/2000/svg"/>',
      });
      const body = bodyAt(deck.slides, FIRST);

      expect(body).toMatch(/src="data:image\/svg\+xml;base64,/u);
      expect(body).toContain('href="https://example.com/"');
    }),
  );

  test.effect(
    "refuses images outside the deck, unsafe schemes, loose slides and missing ones",
    () =>
      Effect.gen(function* refused() {
        const outside = yield* refusal({
          "SUMMARY.md": "* [One](one.html)\n",
          "one.html": '<section><img src="../../../../etc/logo.png"></section>',
        });
        const unsafe = yield* refusal({
          "SUMMARY.md": "* [One](one.html)\n",
          "one.html": '<section><a href="javascript:alert(1)">x</a></section>',
        });
        const loose = yield* refusal({
          "SUMMARY.md": "* [One](one.html)\n",
          "one.html": "<h1>loose</h1>",
        });
        const missing = yield* refusal({ "SUMMARY.md": "* [One](missing.html)\n" });

        expect(outside).toContain("outside the document folder");
        expect(unsafe).toContain("only http, https, mailto, tel and image data links");
        expect(loose).toContain("one <section>");
        expect(missing).toContain("missing.html");
      }),
  );
});

layer(nodeServices)("render of a read deck", (test) => {
  test.effect("pins a message to the bottom and centers a statement slide", () =>
    Effect.gen(function* message() {
      const pinned = yield* read({
        "SUMMARY.md": "# Deck\n\n* [Body](a.html)\n",
        "a.html": '<section><p>A</p><p class="message">Point</p></section>',
      });
      const html = render(pinned);

      expect(html).toContain('<p class="message">Point</p>');
      expect(html).toMatch(/\.slide > \.message \{ position: absolute;[^}]*bottom:/u);
      expect(html).toMatch(/\.slide\.statement \{ display: flex;[^}]*justify-content: center;/u);
      expect(html).toContain(".slide.statement > .message { position: static; }");
    }),
  );
});
