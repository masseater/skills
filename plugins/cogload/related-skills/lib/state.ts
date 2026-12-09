import { tmpdir } from "node:os";

import { Array as Arr, Config, Effect, FileSystem, Path, Schema, String as Str } from "effect";

/** @hime5 cogload.related-skills.lib.state.unsafe */
const UNSAFE = /[^A-Za-z0-9_-]/gu;
/** @hime5 cogload.related-skills.lib.state.area */
const AREA = "related-skills";

/** @hime5 cogload.related-skills.lib.state.shown-file */
const ShownFile = Schema.Array(Schema.String).pipe(Schema.fromJsonString);
const decodeShown = Schema.decodeUnknownEffect(ShownFile);
const encodeShown = Schema.encodeEffect(ShownFile);

/** @internal */
export const stateDirectory = Effect.fn("stateDirectory")(function* stateDirectory() {
  const path = yield* Path.Path;
  const fallback = path.join(tmpdir(), "cogload");
  return yield* Config.NonEmptyString("CLAUDE_PLUGIN_DATA").pipe(Config.withDefault(fallback));
});

const fileOf = Effect.fn("fileOf")(function* fileOf(directory: string, session: string) {
  const path = yield* Path.Path;
  return path.join(directory, AREA, `${Str.replaceAll(UNSAFE, "_")(session)}.json`);
});

/** @internal */
export const readShown = Effect.fn("readShown")(function* readShown(
  directory: string,
  session: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* fileOf(directory, session);
  const names = yield* fs.readFileString(file).pipe(
    Effect.flatMap(decodeShown),
    Effect.orElseSucceed((): readonly string[] => []),
  );
  return new Set(names);
});

/** @internal */
export const recordShown = Effect.fn("recordShown")(function* recordShown(
  directory: string,
  session: string,
  shown: ReadonlySet<string>,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = yield* fileOf(directory, session);
  yield* fs.makeDirectory(path.join(directory, AREA), { recursive: true });
  const text = yield* encodeShown(Arr.fromIterable(shown));
  yield* fs.writeFileString(file, text);
}, Effect.ignore());
