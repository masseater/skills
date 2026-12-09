import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, Path } from "effect";

import { repositoryWithMod } from "./mod-fixture.test.support.ts";
import { modDirectoriesOf, modsIn } from "./mods.ts";

/** @hime5 skills.mods-test.lists-only-mods */
const listsOnlyMods = Effect.gen(function* listsOnlyMods() {
  const path = yield* Path.Path;
  const root = yield* repositoryWithMod("export const register = () => 1;\n");
  const mods = yield* modsIn(root);
  const plugin = path.join(root, "plugins/mod");

  expect(mods).toStrictEqual([{ plugin, directory: path.join(plugin, "hooks") }]);
});

layer(nodeServices)("mods", (it) => {
  it.effect("names the directory of each module once", () =>
    Effect.sync(() => {
      expect(
        modDirectoriesOf('{ "modules": ["./register.ts", "register-more.ts", "./ui/panel.tsx"] }'),
      ).toStrictEqual(["hooks", "hooks/ui"]);
    }),
  );

  it.effect("finds nothing in a hooks file without modules", () =>
    Effect.sync(() => {
      expect(modDirectoriesOf('{ "hooks": {} }')).toStrictEqual([]);
    }),
  );

  it.effect("lists only the plugins whose hooks file names modules", () =>
    Effect.scoped(listsOnlyMods),
  );
});
