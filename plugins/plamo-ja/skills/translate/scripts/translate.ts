import { runMain } from "@r_masseater/masseater-utils/node-main";
import {
  Array as Arr,
  Console,
  Duration,
  Effect,
  FileSystem,
  Option,
  Ref,
  Runtime,
  Schema,
} from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { dataDirOf, serverCommand, settingsIn } from "#/hooks/lib/config.ts";
import type { Settings } from "#/hooks/lib/config.ts";
import { renderLines, splitLines } from "#/hooks/lib/render.ts";
import { ensureServer } from "#/hooks/lib/server.ts";
import { translateSources } from "#/hooks/lib/translator.ts";

const VERSION = "0.0.0";
const SERVER_WAIT = Duration.minutes(1);
const NO_SERVER = 1;
const UNTRANSLATED = 3;

const DOCUMENT_CONTEXT =
  "A technical document written by a software developer. " +
  "Keep technical terms, file paths, commands, identifiers, URLs and inline code unchanged.";

const taggedError = Schema.TaggedError;

class TranslateFailed extends taggedError<TranslateFailed, { readonly brand: unique symbol }>()(
  "TranslateFailed",
  { exit: Schema.Finite, message: Schema.String },
) {
  public override readonly [Runtime.errorExitCode] = this.exit;
  public override readonly [Runtime.errorReported] = false;
}

const failWith = (exit: number, message: string): Effect.Effect<never, TranslateFailed> =>
  Console.error(message).pipe(Effect.andThen(TranslateFailed.make({ exit, message })));

const documentSettings = (settings: Settings): Settings => ({
  ...settings,
  context: DOCUMENT_CONTEXT,
  form: Option.orElse(settings.form, () => Option.some("plain" as const)),
});

interface Options {
  readonly input: string;
  readonly out: Option.Option<string>;
  readonly data: Option.Option<string>;
}

const translatedText = Effect.fn("translatedText")(function* translatedText(
  text: string,
  settings: Settings,
) {
  const failures = yield* Ref.make<readonly string[]>([]);
  const rendered = yield* renderLines(splitLines(text), Option.none(), (sources) =>
    translateSources(sources, [], settings, (failure) =>
      Ref.update(failures, Arr.append(failure.en)),
    ).pipe(
      Effect.map((results) =>
        Arr.map(Arr.zip(sources, results), ([en, ja]) => Option.getOrElse(ja, () => en)),
      ),
    ),
  );
  return { text: rendered.text, failures: yield* Ref.get(failures) };
});

const written = Effect.fn("written")(function* written(out: Option.Option<string>, text: string) {
  const fs = yield* FileSystem.FileSystem;
  yield* Option.match(out, {
    onNone: () => Console.log(text),
    onSome: (file) => fs.writeFileString(file, text),
  });
});

const translateFile = Effect.fn("translateFile")(function* translateFile(options: Options) {
  const fs = yield* FileSystem.FileSystem;
  const dataDir = yield* dataDirOf(options.data);
  const settings = documentSettings(yield* settingsIn(dataDir));
  const command = yield* serverCommand;
  if (!(yield* ensureServer(settings.url, command, SERVER_WAIT))) {
    return yield* failWith(
      NO_SERVER,
      `No PLaMo server answers at ${settings.url}. Run \`plamo-ja.ts install\` first.`,
    );
  }
  const source = yield* fs.readFileString(options.input);
  const result = yield* translatedText(source, settings);
  yield* written(options.out, result.text);
  if (Arr.isReadonlyArrayNonEmpty(result.failures)) {
    const lines = Arr.join(
      Arr.map(result.failures, (en) => `untranslated: ${en}`),
      "\n",
    );
    return yield* failWith(UNTRANSLATED, lines);
  }
});

const command = Command.make(
  "translate",
  {
    input: Argument.File("input", { mustExist: true }).pipe(
      Argument.withDescription("The Markdown file to translate"),
    ),
    out: Flag.File("out").pipe(Flag.withDescription("The translated file"), Flag.optional),
    data: Flag.Directory("data").pipe(
      Flag.withDescription("The plamo-ja data directory"),
      Flag.optional,
    ),
  },
  translateFile,
);

runMain("plamo-ja")(Command.run(command, { version: VERSION }));
