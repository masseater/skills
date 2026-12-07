import { Array as Arr, Console, Effect, Path, Runtime, Schema } from "effect";

import { checkModVendor } from "./mod-vendor.ts";

const FAILED = 1;

const taggedError = Schema.TaggedError;

class ModVendorChanged extends taggedError<ModVendorChanged, { readonly brand: unique symbol }>()(
  "ModVendorChanged",
  { count: Schema.Finite },
) {
  public override readonly [Runtime.errorExitCode] = FAILED;
  public override readonly [Runtime.errorReported] = false;
}

/** @internal */
export const modVendorCommand = Effect.gen(function* modVendorCommand() {
  const path = yield* Path.Path;
  const root = path.resolve(".");
  const problems = yield* checkModVendor(root);
  yield* Effect.forEach(
    problems,
    ({ vendor, message }) => Console.error(`${path.relative(root, vendor)}: ${message}`),
    { concurrency: 1, discard: true },
  );
  yield* Effect.when(
    ModVendorChanged.make({ count: problems.length }),
    Effect.succeed(Arr.isReadonlyArrayNonEmpty(problems)),
  );
});
