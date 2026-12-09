import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Effect, FileSystem, Option, Path, String as Str, pipe } from "effect";
import { Argument, Command } from "effect/cli";
import { Base64 } from "effect/encoding";

import { browserCall, printedDeck } from "./browser.ts";
import type { BrowserPage } from "./browser.ts";
import { readDeck } from "./deck.ts";
import type { Deck } from "./deck.ts";
import { render } from "./render.ts";

/** @hime5 cogload.gitbook-slides.preview.version */
const VERSION = "0.0.0";
/** @hime5 cogload.gitbook-slides.preview.columns */
const COLUMNS = 3;
/** @hime5 cogload.gitbook-slides.preview.tile */
const TILE = 480;
/** @hime5 cogload.gitbook-slides.preview.gap */
const GAP = 24;
/** @hime5 cogload.gitbook-slides.preview.sheet-height */
const SHEET_HEIGHT = 400;
/** @hime5 cogload.gitbook-slides.preview.next */
const NEXT = 1;
/** @hime5 cogload.gitbook-slides.preview.sequential */
const sequential = { concurrency: 1 } as const;

const shotsOf = Effect.fn("shotsOf")(function* shotsOf(page: BrowserPage) {
  const slides = yield* browserCall(() => page.locator(".slide").all());
  return yield* Effect.forEach(
    slides,
    (slide) =>
      browserCall(() => slide.screenshot()).pipe(Effect.map((bytes) => Base64.encode(bytes))),
    sequential,
  );
});

const sheetOf = (deck: Deck, shots: readonly string[]): string => {
  const tiles = pipe(
    deck.slides,
    Arr.map((slide, index) => {
      const shot = Option.getOrElse(Arr.get(shots, index), () => "");
      const title = Str.replaceAll("<", "&lt;")(slide.title);
      return `<figure><img src="data:image/png;base64,${shot}"><figcaption>${index + NEXT}. ${title}</figcaption></figure>`;
    }),
    Arr.join(""),
  );
  return `<style>body{margin:0;padding:${GAP}px;background:#e9ebe8;font:16px system-ui,sans-serif;color:#1d2424}main{display:grid;grid-template-columns:repeat(${COLUMNS},${TILE}px);gap:${GAP}px}figure{margin:0}img{display:block;width:${TILE}px;border:1px solid #cfd4cf}figcaption{margin-top:8px}</style><main>${tiles}</main>`;
};

const pictured = Effect.fn("pictured")(function* pictured(
  deck: Deck,
  htmlPath: string,
  out: string,
) {
  const page = yield* printedDeck(htmlPath);
  const shots = yield* shotsOf(page);
  yield* browserCall(() => page.emulateMedia({ media: "screen" }));
  const width = COLUMNS * (TILE + GAP) + GAP;
  yield* browserCall(() => page.setViewportSize({ width, height: SHEET_HEIGHT }));
  yield* browserCall(() => page.setContent(sheetOf(deck, shots)));
  yield* browserCall(() => page.screenshot({ path: out, fullPage: true }));
}, Effect.scoped);

/** @hime5 cogload.gitbook-slides.preview.command */
const command = Command.make(
  "preview",
  {
    source: Argument.String("deck").pipe(Argument.withDescription("The folder of the deck")),
    png: Argument.String("png").pipe(
      Argument.withDescription("The PNG to write every slide into as tiles"),
    ),
  },
  Effect.fn("preview")(function* preview({ source, png }) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const deck = yield* readDeck(path.resolve(source));
    const work = yield* fs.makeTempDirectoryScoped({ prefix: "gitbook-slides-" });
    const htmlPath = path.join(work, "index.html");
    yield* fs.writeFileString(htmlPath, render(deck));
    yield* pictured(deck, htmlPath, path.resolve(png));
  }, Effect.scoped),
);

command.pipe(Command.run({ version: VERSION }), runMain("gitbook-slides-preview"));
