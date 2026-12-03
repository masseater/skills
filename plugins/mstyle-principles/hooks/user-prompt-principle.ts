import { cacheRootEffect, readHookInput, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import { DateTime, Effect, FileSystem, Path, Schema, String as Str } from "effect";

import { CACHE_SEGMENTS, opensPrincipleSession } from "./lib/principle-guard.ts";

const text = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const PromptInput = Schema.Struct({ session_id: text, prompt: text });

const opened = Effect.fn("opened")(function* opened(sessionId: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* cacheRootEffect(CACHE_SEGMENTS);
  const now = yield* DateTime.now;
  yield* fs.makeDirectory(root, { recursive: true });
  yield* fs.writeFileString(path.join(root, path.basename(sessionId)), DateTime.formatIso(now));
});

runHook("mstyle-principles")(
  Effect.gen(function* userPromptPrinciple() {
    const input = yield* readHookInput(PromptInput);
    if (Str.isEmpty(input.session_id) || !opensPrincipleSession(input.prompt)) {
      return;
    }
    yield* Effect.ignore(opened(input.session_id));
  }),
);
