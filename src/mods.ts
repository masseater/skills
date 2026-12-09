import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";

/** @hime5 skills.mods.plugins */
const PLUGINS = "plugins";
/** @hime5 skills.mods.plugin-file */
const PLUGIN_FILE = ".claude-plugin/plugin.json";
/** @hime5 skills.mods.hooks-file-2 */
const HOOKS_FILE = "hooks/hooks.json";
/** @hime5 skills.mods.concurrency */
const CONCURRENCY = 4;
/** @hime5 skills.mods.parent */
const PARENT = 1;

/** @hime5 skills.mods.modules */
const Modules = Schema.String.pipe(Schema.Array, Schema.optional);
/** @hime5 skills.mods.hooks-file */
const HooksFile = Schema.fromJsonString(Schema.Struct({ modules: Modules }));
const decodeHooks = Schema.decodeUnknownOption(HooksFile);

/**
 * @hime5 skills.mods.mod
 * @internal
 */
export interface Mod {
  readonly plugin: string;
  readonly directory: string;
}

const directoryOf = (module: string): string => {
  const parts = pipe(
    Str.split(`hooks/${module}`, "/"),
    Arr.filter((part) => part !== "" && part !== "."),
  );
  return Arr.join(Arr.dropRight(parts, PARENT), "/");
};

/** @internal */
export const modDirectoriesOf = (hooks: string): readonly string[] =>
  pipe(
    decodeHooks(hooks),
    Option.flatMap(({ modules }) => Option.fromNullishOr(modules)),
    Option.getOrElse((): readonly string[] => []),
    Arr.map(directoryOf),
    Arr.dedupe,
  );

const modsOfPlugin = Effect.fn("modsOfPlugin")(function* modsOfPlugin(plugin: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const isPlugin = yield* fs
    .exists(path.join(plugin, PLUGIN_FILE))
    .pipe(Effect.orElseSucceed(() => false));
  const hooks = yield* fs.readFileString(path.join(plugin, HOOKS_FILE)).pipe(Effect.option);
  return pipe(
    hooks,
    Option.filter(() => isPlugin),
    Option.match({ onNone: (): readonly string[] => [], onSome: modDirectoriesOf }),
    Arr.map((directory): Mod => ({ plugin, directory: path.join(plugin, directory) })),
  );
});

/** @internal */
export const modsIn = Effect.fn("modsIn")(function* modsIn(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const plugins = path.join(root, PLUGINS);
  const names = yield* fs
    .readDirectory(plugins)
    .pipe(Effect.orElseSucceed((): readonly string[] => []));
  const found = yield* Effect.forEach(
    Arr.sort(names, Order.String),
    (name) => modsOfPlugin(path.join(plugins, name)),
    { concurrency: CONCURRENCY },
  );
  return Arr.flatten(found);
});
