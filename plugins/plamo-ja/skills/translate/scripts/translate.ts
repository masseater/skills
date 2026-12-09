import { runMainWith } from "@r_masseater/masseater-utils/node-main";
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
  pipe,
} from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { Digest } from "effect/crypto";

import { dataDirOf, serverCommand, settingsIn } from "#/hooks/lib/config.ts";
import type { Settings } from "#/hooks/lib/config.ts";
import { renderLines, splitLines } from "#/hooks/lib/render.ts";
import { ensureServer } from "#/hooks/lib/server.ts";
import { translateSources } from "#/hooks/lib/translator.ts";

/** @hime5 plamo-ja.translate.translate.version */
const VERSION = "0.0.0";
/** @hime5 plamo-ja.translate.translate.server-wait-minutes */
const SERVER_WAIT_MINUTES = 1;
/** @hime5 plamo-ja.translate.translate.server-wait */
const SERVER_WAIT = Duration.minutes(SERVER_WAIT_MINUTES);
/** @hime5 plamo-ja.translate.translate.no-server */
const NO_SERVER = 1;
/** @hime5 plamo-ja.translate.translate.untranslated */
const UNTRANSLATED = 3;

/** @hime5 plamo-ja.translate.translate.document-context */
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

/** @hime5 plamo-ja.translate.translate.options */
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
    translateSources(sources, [], {
      settings,
      onFailure: (failure) => Ref.update(failures, Arr.append(failure.en)),
    }).pipe(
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

const servedSettings = Effect.fn("servedSettings")(function* servedSettings(
  data: Option.Option<string>,
) {
  const dataDir = yield* dataDirOf(data);
  const stored = yield* settingsIn(dataDir);
  const settings = documentSettings(stored);
  const command = yield* serverCommand;
  if (yield* ensureServer(settings.url, command, SERVER_WAIT)) {
    return settings;
  }
  return yield* failWith(
    NO_SERVER,
    `No PLaMo server answers at ${settings.url}. Run \`plamo-ja.ts install\` first.`,
  );
});

const reported = (failures: readonly string[]): Effect.Effect<void, TranslateFailed> => {
  if (Arr.isReadonlyArrayEmpty(failures)) {
    return Effect.void;
  }
  const lines = pipe(
    failures,
    Arr.map((en) => `untranslated: ${en}`),
    Arr.join("\n"),
  );
  return failWith(UNTRANSLATED, lines);
};

const translateFile = Effect.fn("translateFile")(function* translateFile(options: Options) {
  const fs = yield* FileSystem.FileSystem;
  const settings = yield* servedSettings(options.data);
  const source = yield* fs.readFileString(options.input);
  const result = yield* translatedText(source, settings);
  yield* written(options.out, result.text);
  yield* reported(result.failures);
});

/** @hime5 plamo-ja.translate.translate.command */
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

command.pipe(
  Command.run({ version: VERSION }),
  runMainWith({ serviceName: "plamo-ja", services: Digest.layerWebCrypto }),
);
