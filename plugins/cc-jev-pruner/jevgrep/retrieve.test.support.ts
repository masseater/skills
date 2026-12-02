import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer, Path, Record as Rec, Ref, String as Str, pipe } from "effect";
import { Digest } from "effect/crypto";

import { jsonText } from "#/hooks/backend.ts";
import { choose } from "#/hooks/choose.ts";
import type { Evaluator } from "#/jevgrep/evaluator.ts";
import { makeReader } from "#/jevgrep/filesystem.ts";
import type { Answers } from "#/jevgrep/provider-reply.ts";
import type { EvaluationRequest } from "#/jevgrep/requests.ts";
import { Parsing } from "#/jevgrep/source.test.support.ts";

const STRONG = 0.9;
const WEAK = 0.1;
export const NONE = 0;
const ONE = 1;
const POLICY = { hidden: false, noIgnore: false, includeDependencies: false, exclude: [] };

/** @internal */
export const TestServices = Layer.mergeAll(nodeServices, Digest.layerWebCrypto, Parsing);

const answered = (request: EvaluationRequest): Answers => {
  const touches = Str.includes("EVENTS")(jsonText(request.state));
  return pipe(
    request.questions,
    Rec.map((question) => choose(touches && !Str.includes("colors.ts")(question), STRONG, WEAK)),
  );
};

export const fakeEvaluator = Effect.fn("fakeEvaluator")(function* fakeEvaluator() {
  const requests = yield* Ref.make(NONE);
  return {
    evaluate: (request: EvaluationRequest): Effect.Effect<Answers> =>
      Ref.update(requests, (count) => count + ONE).pipe(Effect.as(answered(request))),
    requests: Ref.get(requests),
    cacheHits: Effect.succeed(NONE),
    cacheIssues: Effect.succeed([]),
  } satisfies Evaluator;
});

/** @internal */
export const repository = Effect.fn("repository")(function* repository() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "jevgrep-" });
  yield* fs.makeDirectory(path.join(root, "src"));
  yield* fs.writeFileString(
    path.join(root, "src/events.py"),
    "def record_event(event):\n    EVENTS.append(event)\n\n\ndef send_events():\n    post(EVENTS)\n",
  );
  yield* fs.writeFileString(path.join(root, "src/colors.ts"), "export const red = '#f00';\n");
  return yield* makeReader(root, POLICY, []);
});
