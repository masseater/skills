import { Effect, FileSystem, Number as Num, Option } from "effect";

/** @hime5 mstyle.hooks.lib.transcript-file.kib */
const KIB = 1024;
/** @hime5 mstyle.hooks.lib.transcript-file.max-mib */
const MAX_MIB = 32;
/** @hime5 mstyle.hooks.lib.transcript-file.max-bytes */
const MAX_BYTES = MAX_MIB * KIB * KIB;
/** @hime5 mstyle.hooks.lib.transcript-file.nothing */
const NOTHING = 0;

/** @internal */
export const readFrom = Effect.fn("readFrom")(
  function* readFrom(file: string, offset: number) {
    const fs = yield* FileSystem.FileSystem;
    const handle = yield* fs.open(file, { flag: "r" });
    const info = yield* handle.stat;
    const length = Num.clamp(Number(info.size) - offset, { minimum: NOTHING, maximum: MAX_BYTES });
    const bytes = yield* handle.readAlloc(length, { position: BigInt(offset) });
    return Option.getOrElse(bytes, () => new Uint8Array());
  },
  Effect.scoped,
  Effect.orElseSucceed(() => new Uint8Array()),
);
