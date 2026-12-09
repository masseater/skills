import { Effect } from "effect";
import type { FileSystem, Path } from "effect";
import type { Digest } from "effect/crypto";
import type { HttpClient } from "effect/http";

import { renderResult } from "#jevgrep/render.ts";
import { files } from "#jevgrep/search-env.ts";
import type { FilesArgs } from "#jevgrep/search-env.ts";
import { search } from "#jevgrep/search.ts";
import type { SearchArgs } from "#jevgrep/search.ts";
import { JevgrepTools } from "#jevgrep/tools.ts";
import type { Parsers } from "#jevgrep/tree.ts";
import type { TypeScriptParser } from "#jevgrep/typescript-parser.ts";

/** @hime5 cc-jev-pruner.jevgrep-handlers.needs */
type Needs =
  | FileSystem.FileSystem
  | Path.Path
  | Digest.Digest
  | HttpClient.HttpClient
  | Parsers
  | TypeScriptParser;

/**
 * @hime5 cc-jev-pruner.jevgrep-handlers.handlers
 * @internal
 */
export const Handlers = JevgrepTools.toLayer(
  Effect.gen(function* handlers() {
    const context = yield* Effect.context<Needs>();
    return {
      search: (args: SearchArgs): Effect.Effect<string, string> =>
        search(args).pipe(Effect.map(renderResult), Effect.provideContext(context)),
      files: (args: FilesArgs): Effect.Effect<string, string> =>
        files(args).pipe(Effect.provideContext(context)),
    };
  }),
);
