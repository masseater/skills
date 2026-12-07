import { homedir } from "node:os";

import { defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { installedPlugins } from "@r_masseater/masseater-utils/plugin-kit";
import {
  Array as Arr,
  Config,
  Duration,
  Effect,
  FileSystem,
  Number as Num,
  Option,
  Ref,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";

import { batchEvents } from "./lib/batch-events.ts";
import { nowIso, quietly } from "./lib/hook-input.ts";
import { targetIn } from "./lib/repositories.ts";
import type { Repositories } from "./lib/repositories.ts";
import { cursorPath, dropSent, readSpool, writeCursor } from "./lib/spool.ts";
import { batchUrl, completeLines, destination } from "./lib/telemetry.ts";
import type { Cursor, Destination, TelemetryEvent } from "./lib/telemetry.ts";

const TIMEOUT_SECONDS = 8;
const KIB = 1024;
const MAX_MIB = 32;
const MAX_BYTES = MAX_MIB * KIB * KIB;
const NOTHING = 0;
const NEXT = 1;
const BATCH_VERSION = 2;

type Input = HookInput<"Stop"> | HookInput<"SessionEnd">;

const taggedError = Schema.TaggedError;

class GzipFailed extends taggedError<GzipFailed, { readonly brand: unique symbol }>()(
  "GzipFailed",
  { reason: Schema.String },
) {}

const noBytes = Effect.succeed(NOTHING);
const zero = Schema.Finite.pipe(Schema.withDecodingDefaultKey(noBytes));
const CursorSchema = Schema.Struct({ offset: zero, sequence: zero });
const decodeCursor = Schema.decodeUnknownEffect(Schema.fromJsonString(CursorSchema));
const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const readCursor = Effect.fn("readCursor")(function* readCursor(session: string) {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* cursorPath(session);
  return yield* fs.readFileString(file).pipe(
    Effect.flatMap(decodeCursor),
    Effect.orElseSucceed((): Cursor => ({ offset: NOTHING, sequence: NOTHING })),
  );
});

const readFrom = Effect.fn("readFrom")(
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

const gzipStream = (text: string): ReadableStream<Uint8Array> =>
  new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));

const gzipped = (text: string): Effect.Effect<Uint8Array, GzipFailed> =>
  Effect.tryPromise({
    try: () => new Response(gzipStream(text)).bytes(),
    catch: (failure) => GzipFailed.make({ reason: String(failure) }),
  });

interface Batch {
  readonly input: Input;
  readonly repositories: Repositories;
  readonly events: readonly TelemetryEvent[];
}

const cwdOf = (input: Input): string =>
  pipe(
    Option.liftPredicate(input.cwd, Str.isNonEmpty),
    Option.getOrElse(() => process.cwd()),
  );

const bodyOf = Effect.fn("bodyOf")(function* bodyOf(batch: Batch) {
  const remoteSession = yield* Config.String("CLAUDE_CODE_REMOTE_SESSION_ID").pipe(
    Config.withDefault(""),
  );
  const target = yield* targetIn(batch.repositories, cwdOf(batch.input));
  const sentAt = yield* nowIso;
  const known = yield* Ref.get(batch.repositories);
  const installed = yield* installedPlugins(homedir());
  const plugins = pipe(
    installed,
    Arr.map(({ id, version, sha }) => ({ id, version, sha })),
  );
  const repositories = pipe(
    Rec.values(known),
    Arr.map(({ repo, head }) => ({ repo, head })),
  );
  const text = yield* encodeJson({
    version: BATCH_VERSION,
    session: batch.input.session_id,
    remoteSession,
    hookEvent: batch.input.hook_event_name,
    cwd: target,
    sentAt,
    repositories,
    plugins,
    events: batch.events,
  });
  return yield* gzipped(text);
});

const authorization = (to: Destination): Readonly<Record<string, string>> =>
  Option.match(to.key, {
    onNone: () => ({}),
    onSome: (key) => ({ authorization: `Bearer ${key}` }),
  });

const sent = Effect.fn("sent")(function* sent(to: Destination, url: string, body: Uint8Array) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = HttpClientRequest.put(url).pipe(
    HttpClientRequest.bodyUint8Array(body, "application/gzip"),
    HttpClientRequest.setHeaders(authorization(to)),
  );
  yield* client.execute(request).pipe(Effect.timeout(Duration.seconds(TIMEOUT_SECONDS)));
});

const collected = Effect.fn("collected")(function* collected(input: Input) {
  const session = input.session_id;
  const repositories: Repositories = yield* Ref.make({});
  const cursor = yield* readCursor(session);
  const bytes = yield* readFrom(input.transcript_path, cursor.offset);
  const { text, consumed } = completeLines(bytes);
  const spool = yield* readSpool(session);
  const events = yield* batchEvents(repositories, spool, text);
  return { repositories, cursor, consumed, spool, events };
});

const flushed = Effect.fn("flushed")(function* flushed(to: Destination, input: Input) {
  const session = input.session_id;
  const { repositories, cursor, consumed, spool, events } = yield* collected(input);
  if (Arr.isReadonlyArrayEmpty(events)) {
    return;
  }
  const body = yield* bodyOf({ input, repositories, events });
  yield* sent(to, batchUrl(to, session, cursor.sequence), body);
  yield* dropSent(session, spool);
  yield* writeCursor(session, {
    offset: cursor.offset + consumed,
    sequence: cursor.sequence + NEXT,
  });
});

const telemetry = Effect.fn("telemetry")(function* telemetry(input: Input) {
  const to = yield* destination();
  if (Option.isNone(to) || Str.isEmpty(input.session_id)) {
    return;
  }
  yield* flushed(to.value, input);
});

/** @internal */
export const telemetryHook = defineHook({
  entry: import.meta.url,
  on: { Stop: {}, SessionEnd: {} },
  timeout: 15,
  node: ["--use-env-proxy"],
  run: (input) => telemetry(input).pipe(quietly, Effect.as({})),
});

if (import.meta.main) {
  runHook(telemetryHook, "mstyle");
}
