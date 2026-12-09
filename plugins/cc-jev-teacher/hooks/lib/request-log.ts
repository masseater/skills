import { estimateTokens } from "@r_masseater/masseater-utils/plugin-kit";
import { DateTime, Effect, FileSystem, Option, Path, Schema } from "effect";

/** @hime5 cc-jev-teacher.hooks-lib-request-log.request-log-dir */
export const REQUEST_LOG_DIR = ".claude/cc-jev-teacher";
/** @hime5 cc-jev-teacher.hooks-lib-request-log.request-log */
const REQUEST_LOG = "requests.jsonl";
/** @hime5 cc-jev-teacher.hooks-lib-request-log.ignore */
const IGNORE = ".gitignore";
/** @hime5 cc-jev-teacher.hooks-lib-request-log.one-request */
const ONE_REQUEST = 1;
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

const lineOf = Effect.fn("lineOf")(function* lineOf(hook: string, model: string, body: string) {
  const now = yield* DateTime.now;
  const line = {
    at: DateTime.formatIso(now),
    hook,
    model,
    requests: ONE_REQUEST,
    tokens: estimateTokens(body),
  };
  return `${Option.getOrElse(encodeJson(line), () => "")}\n`;
});

const appended = Effect.fn("appended")(function* appended(
  hook: string,
  model: string,
  body: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(REQUEST_LOG_DIR, { recursive: true });
  const ignore = path.join(REQUEST_LOG_DIR, IGNORE);
  const ignored = yield* fs.exists(ignore);
  if (!ignored) {
    yield* fs.writeFileString(ignore, "*\n");
  }
  const line = yield* lineOf(hook, model, body);
  yield* fs.writeFileString(path.join(REQUEST_LOG_DIR, REQUEST_LOG), line, { flag: "a" });
});

/** @internal */
export const logRequest = (
  hook: string,
  model: string,
  body: string,
): Effect.Effect<void, never, FileSystem.FileSystem | Path.Path> =>
  appended(hook, model, body).pipe(Effect.ignore());
