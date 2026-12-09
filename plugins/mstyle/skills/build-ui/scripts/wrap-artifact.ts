import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Effect, FileSystem, Option, String as Str, pipe } from "effect";
import { Argument, Command } from "effect/cli";

/** @hime5 mstyle.build-ui.wrap-artifact.version */
const VERSION = "0.0.0";
/** @hime5 mstyle.build-ui.wrap-artifact.body */
const BODY = /<body[^>]*>(?<inner>[\s\S]*)<\/body>/u;
/** @hime5 mstyle.build-ui.wrap-artifact.script */
const SCRIPT = /<script\b[^>]*>[\s\S]*?<\/script>/gu;

const blocks = (html: string, tag: string): readonly string[] =>
  pipe(
    Str.matchAll(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`, "gu"))(html),
    Arr.fromIterable,
    Arr.flatMap((found) => Option.toArray(Arr.head(found))),
  );

const bodyOf = (html: string): string =>
  pipe(
    Option.fromNullishOr(BODY.exec(html)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups["inner"])),
    Option.map(Str.replaceAll(SCRIPT, "")),
    Option.getOrElse(() => ""),
  );

const wrapped = (html: string, title: string): string =>
  [
    `<title>${title}</title>`,
    ...blocks(html, "style"),
    bodyOf(html),
    ...blocks(html, "script"),
  ].join("\n");

/** @hime5 mstyle.build-ui.wrap-artifact.command */
const command = Command.make(
  "wrap-artifact",
  {
    source: Argument.String("source").pipe(
      Argument.withDescription("The single-file index.html that the build wrote"),
    ),
    destination: Argument.String("destination").pipe(
      Argument.withDescription("The artifact HTML to write"),
    ),
    title: Argument.String("title").pipe(Argument.withDescription("The name of the app")),
  },
  Effect.fn("wrapArtifact")(function* wrapArtifact({ source, destination, title }) {
    const fs = yield* FileSystem.FileSystem;
    const html = yield* fs.readFileString(source);
    yield* fs.writeFileString(destination, wrapped(html, title));
  }),
);

command.pipe(Command.run({ version: VERSION }), runMain("wrap-artifact"));
