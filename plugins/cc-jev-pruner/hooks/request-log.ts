import { jsonText } from "./backend.js";
import { Engine, log, now } from "./engine.js";
import { estimateTokens } from "./tokens.js";
import { DateTime, Effect, Ref, String as Str } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-request-log.request-log-dir */
export const REQUEST_LOG_DIR = ".claude/cc-jev-teacher";
/** @hime5 cc-jev-pruner.hooks-request-log.request-log */
export const REQUEST_LOG = `${REQUEST_LOG_DIR}/requests.jsonl`;
/** @hime5 cc-jev-pruner.hooks-request-log.request-log-ignore */
export const REQUEST_LOG_IGNORE = `${REQUEST_LOG_DIR}/.gitignore`;
/** @hime5 cc-jev-pruner.hooks-request-log.max-log-chars */
const MAX_LOG_CHARS = 1_048_576;
/** @hime5 cc-jev-pruner.hooks-request-log.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-request-log.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.hooks-request-log.request-tally */
export interface RequestTally {
  readonly requests: number;
  readonly tokens: number;
}

/** @hime5 cc-jev-pruner.hooks-request-log.tally */
export type Tally = Ref.Ref<RequestTally>;

export const makeTally: Effect.Effect<Tally> = Ref.make({ requests: NONE, tokens: NONE });

export const counted = (tally: Tally, body: string): Effect.Effect<void> =>
  Ref.update(tally, (sent) => ({
    requests: sent.requests + ONE,
    tokens: sent.tokens + estimateTokens(body),
  }));

/** @hime5 cc-jev-pruner.hooks-request-log.request-line */
export interface RequestLine extends RequestTally {
  readonly at: string;
  readonly hook: string;
  readonly model: string;
}

export const requestLine = (line: RequestLine): string => `${jsonText(line)}\n`;

export const appendedLog = (previous: string, line: string): string =>
  `${Str.takeRight(MAX_LOG_CHARS)(previous)}${line}`;

const previousLog = Effect.fn("previousLog")(function* previousLog() {
  const engine = yield* Engine;
  const present = yield* Effect.promise(() => engine.exists(REQUEST_LOG));
  if (!present) {
    return "";
  }
  return yield* Effect.promise(() => engine.read(REQUEST_LOG));
});

const appendLine = Effect.fn("appendLine")(function* appendLine(line: string) {
  const engine = yield* Engine;
  const ignored = yield* Effect.promise(() => engine.exists(REQUEST_LOG_IGNORE));
  if (!ignored) {
    yield* Effect.promise(() => engine.write(REQUEST_LOG_IGNORE, "*\n"));
  }
  const previous = yield* previousLog();
  yield* Effect.promise(() => engine.write(REQUEST_LOG, appendedLog(previous, line)));
});

export const writeRequestLog = Effect.fn("writeRequestLog")(function* writeRequestLog(
  hook: string,
  model: string,
  tally: Tally,
) {
  const sent = yield* Ref.get(tally);
  if (sent.requests === NONE) {
    return;
  }
  const at = yield* now();
  const line = requestLine({
    at: DateTime.formatIso(DateTime.makeUnsafe(at)),
    hook,
    model,
    ...sent,
  });
  yield* appendLine(line).pipe(Effect.catchDefect(() => log("request log not written")));
});
