import { Effect, Path } from "effect";

import { writeModTypes } from "./mod-types.ts";

/**
 * @hime5 skills.mod-types-command.mod-types-command
 * @internal
 */
export const modTypesCommand = Effect.gen(function* modTypesCommand() {
  const path = yield* Path.Path;
  yield* writeModTypes(path.resolve("."));
});
