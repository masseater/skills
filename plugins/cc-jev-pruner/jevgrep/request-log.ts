import { Clock, DateTime, Effect, FileSystem, Path, Ref } from "effect";

import {
  REQUEST_LOG,
  REQUEST_LOG_DIR,
  REQUEST_LOG_IGNORE,
  appendedLog,
  requestLine,
  estimateTokens,
} from "#hooks/index.ts";
import type { RequestTally } from "#hooks/index.ts";

/** @hime5 cc-jev-pruner.jevgrep-request-log.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-request-log.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-request-log.hook */
const HOOK = "jevgrep";

export const makeSent: Effect.Effect<Ref.Ref<RequestTally>> = Ref.make({
  requests: NONE,
  tokens: NONE,
});

export const countSent = (sent: Ref.Ref<RequestTally>, body: string): Effect.Effect<void> =>
  Ref.update(sent, (tally) => ({
    requests: tally.requests + ONE,
    tokens: tally.tokens + estimateTokens(body),
  }));

const appended = Effect.fn("appended")(function* appended(projectDir: string, line: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(path.join(projectDir, REQUEST_LOG_DIR), { recursive: true });
  const ignore = path.join(projectDir, REQUEST_LOG_IGNORE);
  if (!(yield* fs.exists(ignore))) {
    yield* fs.writeFileString(ignore, "*\n");
  }
  const log = path.join(projectDir, REQUEST_LOG);
  const previous = yield* fs.readFileString(log).pipe(Effect.orElseSucceed(() => ""));
  yield* fs.writeFileString(log, appendedLog(previous, line));
});

/** @internal */
export const writeRequestLog = Effect.fn("writeRequestLog")(function* writeRequestLog(
  projectDir: string,
  model: string,
  sent: Ref.Ref<RequestTally>,
) {
  const tally = yield* Ref.get(sent);
  if (tally.requests === NONE) {
    return;
  }
  const millis = yield* Clock.currentTimeMillis;
  const at = DateTime.formatIso(DateTime.makeUnsafe(millis));
  yield* appended(projectDir, requestLine({ at, hook: HOOK, model, ...tally })).pipe(Effect.ignore);
});
