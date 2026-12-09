import { homedir } from "node:os";

import {
  Array as Arr,
  Config,
  Effect,
  FileSystem,
  Option,
  Path,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

/** @hime5 mstyle.hooks.lib.principles-present.principles-plugin */
export const PRINCIPLES_PLUGIN = "mstyle-principles";

/** @hime5 mstyle.hooks.lib.principles-present.install */
const INSTALL = `/plugin install ${PRINCIPLES_PLUGIN}@masseater`;

/** @hime5 mstyle.hooks.lib.principles-present.missing */
export const MISSING = `${PRINCIPLES_PLUGIN} プラグインが有効になっていない。原則なしで作業してはならない。作業を始めず、持ち主に「${INSTALL} で ${PRINCIPLES_PLUGIN} を入れて有効にしてほしい」と伝えて止まること。ファイルの変更とコマンドは、${PRINCIPLES_PLUGIN} を入れるもの以外すべて止める。`;

/** @hime5 mstyle.hooks.lib.principles-present.prefix */
const PREFIX = `${PRINCIPLES_PLUGIN}@`;
/** @hime5 mstyle.hooks.lib.principles-present.managed-settings */
const MANAGED_SETTINGS = "/etc/claude-code/managed-settings.json";

/** @hime5 mstyle.hooks.lib.principles-present.settings-layer */
const SettingsLayer = Schema.Struct({
  enabledPlugins: Schema.Record(Schema.String, Schema.Unknown),
});

const decodeLayer = Schema.decodeUnknownOption(SettingsLayer);
const decodeJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

const switchesIn = (layer: unknown): readonly boolean[] =>
  pipe(
    decodeLayer(layer),
    Option.map((settings) =>
      pipe(
        Rec.toEntries(settings.enabledPlugins),
        Arr.filter(([key]) => Str.startsWith(PREFIX)(key)),
        Arr.map(([, value]) => value),
        Arr.filter(Predicate.isBoolean),
      ),
    ),
    Option.getOrElse((): readonly boolean[] => []),
  );

export const principlesSwitch = (layers: readonly unknown[]): Option.Option<boolean> =>
  pipe(layers, Arr.flatMap(switchesIn), Arr.last);

/** @hime5 mstyle.hooks.lib.principles-present.synced-manifest */
const SyncedManifest = Schema.Struct({
  plugins: Schema.Array(Schema.Struct({ name: Schema.String })),
});

const decodeManifest = Schema.decodeUnknownOption(SyncedManifest);

const syncedNames = (manifest: unknown): readonly string[] =>
  pipe(
    decodeManifest(manifest),
    Option.map(({ plugins }) =>
      pipe(
        plugins,
        Arr.map(({ name }) => name),
      ),
    ),
    Option.getOrElse((): readonly string[] => []),
  );

export const principlesSynced = (manifests: readonly unknown[]): boolean =>
  pipe(
    manifests,
    Arr.flatMap(syncedNames),
    Arr.some((name) => name === PRINCIPLES_PLUGIN),
  );

/** @hime5 mstyle.hooks.lib.principles-present.settings-dirs */
export interface SettingsDirs {
  readonly configDir: string;
  readonly projectDir: string;
}

/** @internal */
export const settingsFiles = Effect.fn("settingsFiles")(function* settingsFiles(
  dirs: SettingsDirs,
) {
  const path = yield* Path.Path;
  return [
    path.join(dirs.configDir, "settings.json"),
    path.join(dirs.projectDir, ".claude", "settings.json"),
    path.join(dirs.projectDir, ".claude", "settings.local.json"),
    MANAGED_SETTINGS,
  ];
});

const settingsDirs = Effect.fn("settingsDirs")(function* settingsDirs() {
  const path = yield* Path.Path;
  const home = path.join(homedir(), ".claude");
  const configDir = yield* Config.NonEmptyString("CLAUDE_CONFIG_DIR").pipe(
    Config.withDefault(home),
  );
  const here = process.cwd();
  const projectDir = yield* Config.NonEmptyString("CLAUDE_PROJECT_DIR").pipe(
    Config.withDefault(here),
  );
  return { configDir, projectDir } satisfies SettingsDirs;
});

const readLayer = Effect.fn("readLayer")(function* readLayer(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readFileString(file).pipe(
    Effect.flatMap(decodeJson),
    Effect.orElseSucceed((): unknown => ({})),
  );
});

const syncedManifests = Effect.fn("syncedManifests")(function* syncedManifests(configDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = path.join(configDir, "plugins", "synced");
  const accounts = yield* fs
    .readDirectory(root)
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  const manifests = pipe(
    accounts,
    Arr.map((account) => path.join(root, account, "manifest.json")),
  );
  return yield* Effect.forEach(manifests, readLayer, { concurrency: 1 });
});

/** @internal */
export const principlesPresent = Effect.fn("principlesPresent")(function* principlesPresent() {
  const dirs = yield* settingsDirs();
  const files = yield* settingsFiles(dirs);
  const layers = yield* Effect.forEach(files, readLayer, { concurrency: 1 });
  const manifests = yield* syncedManifests(dirs.configDir);
  return Option.getOrElse(principlesSwitch(layers), () => principlesSynced(manifests));
});

/** @hime5 mstyle.hooks.lib.principles-present.file-tools */
const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);

export const blocksWithoutPrinciples = (call: {
  readonly toolName: string;
  readonly toolInput: Readonly<Record<string, unknown>>;
}): boolean => {
  if (FILE_TOOLS.has(call.toolName)) {
    return true;
  }
  const { command } = call.toolInput;
  return (
    call.toolName === "Bash" &&
    !(Predicate.isString(command) && Str.includes(PRINCIPLES_PLUGIN)(command))
  );
};
