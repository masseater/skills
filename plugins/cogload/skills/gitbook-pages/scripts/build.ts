import { runMain } from "@r_masseater/masseater-utils/node-main";
import {
  Array as Arr,
  Console,
  Effect,
  FileSystem,
  Path,
  Record as Rec,
  Schema,
  pipe,
} from "effect";
import { Argument, Command } from "effect/cli";

import { requireFile } from "./links.ts";
import { build } from "./site.ts";
import type { Built } from "./site.ts";

/** @hime5 cogload.gitbook-pages.build.version */
const VERSION = "0.0.0";
/** @hime5 cogload.gitbook-pages.build.indent */
const INDENT = 2;
/** @hime5 cogload.gitbook-pages.build.sequential */
const sequential = { concurrency: 1 } as const;
const encodePretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: INDENT }));

const copied = Effect.fn("copied")(function* copied(
  outDir: string,
  [name, from]: readonly [string, string],
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* requireFile(from, `${from} is linked but does not exist`);
  yield* fs.copyFile(from, path.join(outDir, name));
});

const written = Effect.fn("written")(function* written(outDir: string, built: Built) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(path.join(outDir, "assets"), { recursive: true });
  yield* Effect.forEach(
    built.files,
    ([name, html]) => fs.writeFileString(path.join(outDir, name), html),
    sequential,
  );
  yield* Effect.forEach(built.assets, (asset) => copied(outDir, asset), sequential);
});

const publishOf = Effect.fn("publishOf")(function* publishOf(outDir: string, built: Built) {
  const path = yield* Path.Path;
  const extra = pipe(
    [...built.files, ...built.assets],
    Arr.map(([name]) => name),
    Arr.filter((name) => name !== "index.html"),
  );
  return {
    file_path: path.join(outDir, "index.html"),
    files: Rec.fromEntries(
      pipe(
        extra,
        Arr.map((name) => [name, path.join(outDir, name)] as const),
      ),
    ),
  };
});

/** @hime5 cogload.gitbook-pages.build.command */
const command = Command.make(
  "build",
  {
    source: Argument.String("source").pipe(
      Argument.withDescription("The folder that holds SUMMARY.md and the pages it links"),
    ),
    out: Argument.String("out").pipe(Argument.withDescription("The folder to write the site to")),
  },
  Effect.fn("buildSite")(function* buildSite({ source, out }) {
    const path = yield* Path.Path;
    const built = yield* build(path.resolve(source));
    const outDir = path.resolve(out);
    yield* written(outDir, built);
    const publish = yield* publishOf(outDir, built);
    const text = yield* encodePretty(publish);
    yield* Console.log(text);
  }),
);

command.pipe(Command.run({ version: VERSION }), runMain("gitbook-pages"));
