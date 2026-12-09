import { Effect, FileSystem, Path, Record as Rec } from "effect";

/** @hime5 skills.mod-fixture-test-support.mod-files */
const MOD_FILES: Readonly<Record<string, string>> = {
  "plugins/mod/.claude-plugin/plugin.json": '{ "name": "mod" }\n',
  "plugins/mod/hooks/hooks.json": '{ "modules": ["./register.ts"] }\n',
  "plugins/plain/.claude-plugin/plugin.json": '{ "name": "plain" }\n',
  "plugins/plain/hooks/hooks.json": '{ "hooks": {} }\n',
};

/** @internal */
export const repositoryWithMod = Effect.fn("repositoryWithMod")(function* repositoryWithMod(
  register: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "mods-" });
  const files = Rec.set(MOD_FILES, "plugins/mod/hooks/register.ts", register);
  yield* Effect.forEach(
    Rec.toEntries(files),
    ([name, text]) => {
      const file = path.join(root, name);
      return fs
        .makeDirectory(path.dirname(file), { recursive: true })
        .pipe(Effect.andThen(fs.writeFileString(file, text)));
    },
    { concurrency: 1, discard: true },
  );
  return root;
});
