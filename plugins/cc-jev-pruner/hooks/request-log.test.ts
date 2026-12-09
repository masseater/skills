import { expect, test } from "claude-code/testing";

import { jsonParsed } from "./backend.ts";
import { withEngine } from "./output.test.support.ts";
import {
  REQUEST_LOG,
  REQUEST_LOG_IGNORE,
  appendedLog,
  counted,
  makeTally,
  writeRequestLog,
} from "./request-log.ts";
import { Array as Arr, Effect, MutableRef, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-request-log-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-request-log-test.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.hooks-request-log-test.old-lines */
const OLD_LINES = 524_288;
/** @hime5 cc-jev-pruner.hooks-request-log-test.max-chars */
const MAX_CHARS = 1_048_580;

/** @hime5 cc-jev-pruner.hooks-request-log-test.written */
interface Written {
  readonly path: string;
  readonly text: string;
}

const lineOf = (written: readonly Written[]): unknown =>
  pipe(
    Arr.findFirst(written, (found) => found.path === REQUEST_LOG),
    Option.flatMap((found) => jsonParsed(Str.trim(found.text))),
    Option.getOrNull,
  );

test("the request log records the hook, the model, the count and a token estimate", () => {
  const writes = MutableRef.make<readonly Written[]>([]);
  const engine = withEngine({
    write: (path, text) => {
      MutableRef.update(writes, (before) => [...before, { path, text }]);
      return Promise.resolve();
    },
  });
  return Effect.gen(function* logged() {
    const tally = yield* makeTally;
    yield* counted(tally, '{"state":"a b c","questions":{}}');
    yield* counted(tally, "x");
    yield* writeRequestLog("bash-output", "respan/span-01-lite", tally);
    const written = MutableRef.get(writes);

    expect(lineOf(written)).toMatchObject({
      hook: "bash-output",
      model: "respan/span-01-lite",
      requests: TWO,
      at: "1970-01-01T00:00:00.000Z",
    });

    const ignored = pipe(
      written,
      Arr.some((found) => found.path === REQUEST_LOG_IGNORE && found.text === "*\n"),
    );

    expect(ignored).toBe(true);
  }).pipe(engine, Effect.runPromise);
});

test("nothing is written when no request was sent", () => {
  const writes = MutableRef.make(NONE);
  const engine = withEngine({
    write: () => {
      MutableRef.increment(writes);
      return Promise.resolve();
    },
  });
  return Effect.gen(function* silent() {
    const tally = yield* makeTally;
    yield* writeRequestLog("bash-output", "m", tally);
    const count = MutableRef.get(writes);

    expect(count).toBe(NONE);
  }).pipe(engine, Effect.runPromise);
});

test("only the newest part of a long log is kept", () => {
  const log = appendedLog(Str.repeat(OLD_LINES)("old\n"), "new\n");

  expect([Str.length(log) <= MAX_CHARS, Str.endsWith("old\nnew\n")(log)]).toEqual([true, true]);
});
