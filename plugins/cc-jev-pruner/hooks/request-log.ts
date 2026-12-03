import { jsonText } from "./backend.ts";
import { Engine, log, now } from "./engine.ts";
import { estimateTokens } from "./tokens.ts";
import { DateTime, Effect, Ref, String as Str } from "./vendor/effect.js";

export const REQUEST_LOG_DIR = ".claude/cc-jev-teacher";
export const REQUEST_LOG = `${REQUEST_LOG_DIR}/requests.jsonl`;
export const REQUEST_LOG_IGNORE = `${REQUEST_LOG_DIR}/.gitignore`;
const MAX_LOG_CHARS = 1_048_576;
const NONE = 0;
const ONE = 1;

export interface RequestTally {
  readonly requests: number;
  readonly tokens: number;
}

export type Tally = Ref.Ref<RequestTally>;

export const makeTally: Effect.Effect<Tally> = Ref.make({ requests: NONE, tokens: NONE });

export const counted = (tally: Tally, body: string): Effect.Effect<void> =>
  Ref.update(tally, (sent) => ({
    requests: sent.requests + ONE,
    tokens: sent.tokens + estimateTokens(body),
  }));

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
