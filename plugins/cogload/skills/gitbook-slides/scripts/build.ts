import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Console, Effect, FileSystem, Option, Path, Schema } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { browserCall, pageScoped } from "./browser.ts";
import { readDeck } from "./deck.ts";
import { render, script } from "./render.ts";

const VERSION = "0.0.0";
const INDENT = 2;
const SLIDE = { width: 1920, height: 1080 } as const;
const encodePretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: INDENT }));

const writePdf = Effect.fn("writePdf")(function* writePdf(htmlPath: string, pdfPath: string) {
  const page = yield* pageScoped(SLIDE);
  yield* browserCall(() => page.goto(`file://${htmlPath}`, { waitUntil: "networkidle" }));
  yield* browserCall(() => page.emulateMedia({ media: "print" }));
  yield* browserCall(() =>
    page.pdf({
      path: pdfPath,
      width: `${SLIDE.width}px`,
      height: `${SLIDE.height}px`,
      printBackground: true,
      preferCSSPageSize: true,
    }),
  );
}, Effect.scoped);

const pdfOf = Effect.fn("pdfOf")(function* pdfOf(
  outDir: string,
  htmlPath: string,
  wanted: boolean,
) {
  const path = yield* Path.Path;
  if (!wanted) {
    return Option.none<string>();
  }
  const pdfPath = path.join(outDir, "slides.pdf");
  yield* writePdf(htmlPath, pdfPath);
  return Option.some(pdfPath);
});

const writtenDeck = Effect.fn("writtenDeck")(function* writtenDeck(source: string, outDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(outDir, { recursive: true });
  const deck = yield* readDeck(source);
  const htmlPath = path.join(outDir, "index.html");
  const scriptPath = path.join(outDir, "script.md");
  yield* fs.writeFileString(htmlPath, render(deck));
  yield* fs.writeFileString(scriptPath, script(deck));
  return { htmlPath, scriptPath };
});

const command = Command.make(
  "build",
  {
    source: Argument.String("deck").pipe(
      Argument.withDescription("The folder that holds SUMMARY.md, the slides and deck.css"),
    ),
    out: Argument.String("out").pipe(Argument.withDescription("The folder to write the deck to")),
    pdf: Flag.Boolean("pdf").pipe(
      Flag.withDescription("Also write slides.pdf"),
      Flag.withDefault(false),
    ),
  },
  Effect.fn("buildDeck")(function* buildDeck({ source, out, pdf }) {
    const path = yield* Path.Path;
    const outDir = path.resolve(out);
    const { htmlPath, scriptPath } = yield* writtenDeck(path.resolve(source), outDir);
    const pdfPath = yield* pdfOf(outDir, htmlPath, pdf);
    const result = {
      file_path: htmlPath,
      script: scriptPath,
      ...Option.match(pdfPath, { onNone: () => ({}), onSome: (file) => ({ pdf: file }) }),
    };
    const text = yield* encodePretty(result);
    yield* Console.log(text);
  }),
);

runMain("gitbook-slides")(Command.run(command, { version: VERSION }));
