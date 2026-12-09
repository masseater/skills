import { Buffer } from "node:buffer";
import { promisify } from "node:util";
import { zstdCompress } from "node:zlib";

import { Array as Arr, Effect, pipe } from "effect";

/** @hime5 skills.mod-types-zstd-test-support.padding-size */
const PADDING_SIZE = 64;
/** @hime5 skills.mod-types-zstd-test-support.padding-byte */
const PADDING_BYTE = 7;
/** @hime5 skills.mod-types-zstd-test-support.padding */
const PADDING = Buffer.alloc(PADDING_SIZE, PADDING_BYTE);

const compress = promisify(zstdCompress);

const compressed = (text: string): Effect.Effect<Buffer> =>
  Effect.promise(() => compress(Buffer.from(text)));

/** @hime5 skills.mod-types-zstd-test-support.types */
export const TYPES =
  "// Claude Code function hooks: the plugin API.\ndeclare module 'claude-code' {}\n";

export const binaryWith = (frames: readonly string[]): Effect.Effect<Buffer> =>
  Effect.map(Effect.forEach(frames, compressed, { concurrency: 1 }), (parts) => {
    const padded = pipe(
      parts,
      Arr.flatMap((part) => [part, PADDING]),
    );
    return Buffer.concat([PADDING, ...padded]);
  });
