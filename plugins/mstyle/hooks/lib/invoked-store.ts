import { tmpdir } from "node:os";

import {
  Config,
  DateTime,
  Duration,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  String as Str,
} from "effect";
import type { PlatformError } from "effect";
import type { Digest } from "effect/crypto";

import { InvokedSkills, NO_SKILLS, scanLines } from "./invoked-skills.ts";
import type { InvokedState } from "./invoked-skills.ts";
import { completeLines } from "./telemetry.ts";
import { readFrom } from "./transcript-file.ts";

/** @hime5 mstyle.hooks.lib.invoked-store.unsafe */
const UNSAFE = /[^A-Za-z0-9_-]/gu;
/** @hime5 mstyle.hooks.lib.invoked-store.stale-seconds */
const STALE_SECONDS = 60;
/** @hime5 mstyle.hooks.lib.invoked-store.stale-lock */
const STALE_LOCK = Duration.seconds(STALE_SECONDS);
/** @hime5 mstyle.hooks.lib.invoked-store.nothing */
const NOTHING = 0;

/** @hime5 mstyle.hooks.lib.invoked-store.state-json */
const StateJson = Schema.fromJsonString(InvokedSkills);
const decodeState = Schema.decodeUnknownEffect(StateJson);
const encodeState = Schema.encodeEffect(StateJson);

const stateFile = Effect.fn("stateFile")(function* stateFile(session: string) {
  const path = yield* Path.Path;
  const base = yield* Config.NonEmptyString("CLAUDE_PLUGIN_DATA").pipe(
    Config.withDefault(tmpdir()),
  );
  return path.join(base, "invoked-skills", `${Str.replaceAll(UNSAFE, "_")(session)}.json`);
});

const loadState = Effect.fn("loadState")(function* loadState(file: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readFileString(file).pipe(
    Effect.flatMap(decodeState),
    Effect.orElseSucceed(() => NO_SKILLS),
  );
});

const saveState = Effect.fn("saveState")(function* saveState(file: string, state: InvokedState) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* encodeState(state);
  const temporary = `${file}.${process.pid}.tmp`;
  yield* fs.writeFileString(temporary, text);
  yield* fs.rename(temporary, file);
});

const caughtUp = (
  state: InvokedState,
  transcript: string,
): Effect.Effect<InvokedState, never, FileSystem.FileSystem | Digest.Digest> =>
  Effect.flatMap(readFrom(transcript, state.offset), (bytes) => {
    const { text, consumed } = completeLines(bytes);
    if (consumed === NOTHING) {
      return Effect.succeed(state);
    }
    return Effect.flatMap(scanLines(state, text), (scanned) =>
      caughtUp({ ...scanned, offset: state.offset + consumed }, transcript),
    );
  });

const staleLock = Effect.fn("staleLock")(function* staleLock(lock: string) {
  const fs = yield* FileSystem.FileSystem;
  const info = yield* fs.stat(lock);
  const now = yield* DateTime.now;
  return Option.exists(info.mtime, (made) =>
    Duration.isGreaterThan(
      Duration.millis(DateTime.toEpochMillis(now) - made.getTime()),
      STALE_LOCK,
    ),
  );
});

const tookLock = Effect.fn("tookLock")(function* tookLock(lock: string) {
  const fs = yield* FileSystem.FileSystem;
  const made = yield* fs.makeDirectory(lock).pipe(
    Effect.as(true),
    Effect.orElseSucceed(() => false),
  );
  if (made) {
    return true;
  }
  const stale = yield* staleLock(lock).pipe(Effect.orElseSucceed(() => false));
  if (!stale) {
    return false;
  }
  yield* fs.remove(lock, { recursive: true }).pipe(Effect.ignore);
  return yield* fs.makeDirectory(lock).pipe(
    Effect.as(true),
    Effect.orElseSucceed(() => false),
  );
});

const released = Effect.fn("released")(function* released(lock: string) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.remove(lock, { recursive: true }).pipe(Effect.ignore);
});

/** @internal */
export const withInvokedSkills = <Value, Failure, Needs>(
  session: string,
  transcript: string,
  change: (state: InvokedState) => Effect.Effect<readonly [Value, InvokedState], Failure, Needs>,
): Effect.Effect<
  Option.Option<Value>,
  Failure | PlatformError.PlatformError | Schema.SchemaError | Config.ConfigError,
  Needs | FileSystem.FileSystem | Digest.Digest | Path.Path
> =>
  Effect.gen(function* withSkills() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const file = yield* stateFile(session);
    yield* fs.makeDirectory(path.dirname(file), { recursive: true });
    const lock = `${file}.lock`;
    const took = yield* tookLock(lock);
    if (!took) {
      return Option.none<Value>();
    }
    const held = Effect.gen(function* holding() {
      const before = yield* loadState(file);
      const state = yield* caughtUp(before, transcript);
      const [value, after] = yield* change(state);
      yield* saveState(file, after);
      return Option.some(value);
    });
    return yield* held.pipe(Effect.ensuring(released(lock)));
  });
