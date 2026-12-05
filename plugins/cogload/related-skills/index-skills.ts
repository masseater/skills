import { asDocument, embed } from "@r_masseater/masseater-utils/model-server";
import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Clock, Console, Duration, Effect, Ref, Schema, pipe } from "effect";
import { Command, Argument } from "effect/cli";
import { Digest } from "effect/crypto";

import { findSkills, skillRoots } from "./lib/catalog.ts";
import type { Skill } from "./lib/catalog.ts";
import { releaseLock, takeLock } from "./lib/indexer.ts";
import { stateDirectory } from "./lib/state.ts";
import { documentOf, keyed, missing, readVectors, writeVectors } from "./lib/vectors.ts";
import type { Keyed, Vectors } from "./lib/vectors.ts";

const CHUNK = 32;
const TIMEOUT_MINUTES = 10;
const TIMEOUT = Duration.minutes(TIMEOUT_MINUTES);
const VERSION = "0.0.0";

const taggedError = Schema.TaggedError;

class EmbedFailed extends taggedError<EmbedFailed, { readonly brand: unique symbol }>()(
  "EmbedFailed",
  { reason: Schema.String },
) {}

const embedded = (
  chunk: readonly Keyed<Skill>[],
): Effect.Effect<readonly (readonly number[])[], EmbedFailed> => {
  const texts = pipe(
    chunk,
    Arr.map((skill) => asDocument(documentOf(skill.item))),
  );
  return Effect.tryPromise({
    try: () => embed({ texts, timeoutMillis: Duration.toMillis(TIMEOUT) }),
    catch: (cause) => EmbedFailed.make({ reason: String(cause) }),
  });
};

const embeddedChunk = Effect.fn("embeddedChunk")(function* embeddedChunk(
  directory: string,
  vectors: Vectors,
  chunk: readonly Keyed<Skill>[],
) {
  const vectorsOfChunk = yield* embedded(chunk);
  const added = pipe(
    Arr.zip(chunk, vectorsOfChunk),
    Arr.map(([skill, vector]) => [skill.key, vector] as const),
  );
  const next: Vectors = new Map([...vectors, ...added]);
  yield* writeVectors(directory, next);
  return next;
});

const pendingIn = Effect.fn("pendingIn")(function* pendingIn(cwd: string, vectors: Vectors) {
  const roots = yield* skillRoots(cwd);
  const skills = yield* findSkills(roots);
  const invocable = pipe(
    skills,
    Arr.filter((skill) => skill.invocable),
  );
  const keyedSkills = yield* keyed(invocable);
  return missing(keyedSkills, vectors);
});

const stepped = Effect.fn("stepped")(function* stepped(
  directory: string,
  current: Ref.Ref<Vectors>,
  chunk: readonly Keyed<Skill>[],
) {
  const known = yield* Ref.get(current);
  const next = yield* embeddedChunk(directory, known, chunk);
  yield* Ref.set(current, next);
});

const indexed = Effect.fn("indexed")(function* indexed(directory: string, cwd: string) {
  const vectors = yield* readVectors(directory);
  const pending = yield* pendingIn(cwd, vectors);
  const current = yield* Ref.make(vectors);
  yield* Effect.forEach(
    Arr.chunksOf(pending, CHUNK),
    (chunk) => stepped(directory, current, chunk),
    { concurrency: 1 },
  );
});

const indexSkills = Effect.fn("indexSkills")(
  function* indexSkills({ cwd }: { readonly cwd: string }) {
    const directory = yield* stateDirectory();
    const now = yield* Clock.currentTimeMillis;
    const locked = yield* takeLock(directory, now);
    if (!locked) {
      return;
    }
    const release = Effect.ignore(releaseLock(directory));
    yield* indexed(directory, cwd).pipe(Effect.ensuring(release));
  },
  Effect.tapError((failure) => Console.error(`related-skills index: ${String(failure)}`)),
  Effect.ignore(),
);

const projectArgument = Argument.String("cwd").pipe(
  Argument.withDescription("The project to index skills for"),
);

const command = Command.make("index-skills", { cwd: projectArgument }, indexSkills);

command.pipe(
  Command.run({ version: VERSION }),
  runMainWith({ serviceName: "cogload", services: Digest.layerWebCrypto }),
);
