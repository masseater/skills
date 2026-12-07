import { Effect, Path } from "effect";

import { writeModTypes } from "./mod-types.ts";

/** @internal */
export const modTypesCommand = Effect.gen(function* modTypesCommand() {
  const path = yield* Path.Path;
  yield* writeModTypes(path.resolve("."));
});
