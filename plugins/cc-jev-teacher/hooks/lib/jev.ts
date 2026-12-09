import { stateFor } from "@r_masseater/masseater-utils/plugin-kit";
import type { JevBackend, JevState } from "@r_masseater/masseater-utils/plugin-kit";
import { TypeSafeClient } from "@typesafe-ai/sdk";
import type { NoulQuestion, Questions, SystemOneResult } from "@typesafe-ai/sdk";
import type { FileSystem } from "effect";
import {
  Array as Arr,
  Config,
  Effect,
  Option,
  Path,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { configBackend } from "./backend.ts";
import { logRequest } from "./request-log.ts";

/** @hime5 cc-jev-teacher.hooks-lib-jev.threshold */
export const THRESHOLD = 0.7;

/** @hime5 cc-jev-teacher.hooks-lib-jev.check */
export interface Check {
  readonly question: NoulQuestion;
  readonly reason: string;
  readonly wholeFile: boolean;
}

/** @hime5 cc-jev-teacher.hooks-lib-jev.checks */
export type Checks = Readonly<Record<string, Check>>;

/** @hime5 cc-jev-teacher.hooks-lib-jev.jev */
export interface Jev {
  readonly hook: string;
  readonly backend: JevBackend;
}

/** @hime5 cc-jev-teacher.hooks-lib-jev.noul */
export interface Noul {
  readonly key: string;
  readonly noul: number;
}

const taggedError = Schema.TaggedError;

export class JevFailed extends taggedError<JevFailed, { readonly brand: unique symbol }>()(
  "JevFailed",
  { reason: Schema.String },
) {}

/** @hime5 cc-jev-teacher.hooks-lib-jev.timeout-milliseconds */
const TIMEOUT_MILLISECONDS = 50_000;
/** @hime5 cc-jev-teacher.hooks-lib-jev.max-retries */
const MAX_RETRIES = 1;
/** @hime5 cc-jev-teacher.hooks-lib-jev.no-answer */
const NO_ANSWER = 0;
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

const projectOf = Effect.fn("projectOf")(function* projectOf() {
  const path = yield* Path.Path;
  const dir = yield* Config.String("CLAUDE_PROJECT_DIR").pipe(Config.withDefault(""));
  const project = pipe(
    Option.liftPredicate(dir, Str.isNonEmpty),
    Option.getOrElse(() => path.resolve(".")),
  );
  return path.basename(project);
});

/** @internal */
export const jevOf = Effect.fn("jevOf")(function* jevOf(hook: string, sessionId: string) {
  const project = yield* projectOf();
  const backend = yield* configBackend({ project, hook, sessionId });
  return { hook, backend } satisfies Jev;
});

/** @internal */
export const hasApiKey = (hook: string): Effect.Effect<boolean, Config.ConfigError, Path.Path> =>
  Effect.map(jevOf(hook, ""), (jev) => Str.isNonEmpty(jev.backend.apiKey));

/** @internal */
export const systemOne = <const Asked extends Questions>(
  jev: Jev,
  state: JevState,
  questions: Asked,
): Effect.Effect<SystemOneResult<Asked>, JevFailed, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* asked() {
    const { apiKey, baseURL, model, extra, headers } = jev.backend;
    const body = { ...extra, state: stateFor(jev.backend, state), questions };
    yield* logRequest(
      jev.hook,
      model,
      Option.getOrElse(encodeJson(body), () => ""),
    );
    const client = new TypeSafeClient({
      apiKey,
      baseURL,
      defaultModel: model,
      defaultHeaders: { ...headers },
      timeout: TIMEOUT_MILLISECONDS,
      retry: { maxRetries: MAX_RETRIES },
    });
    return yield* Effect.tryPromise({
      try: () => client.systemOne(body),
      catch: (failure) => JevFailed.make({ reason: String(failure) }),
    });
  });

/** @internal */
export const noulsOf = Effect.fn("noulsOf")(function* noulsOf(
  jev: Jev,
  state: JevState,
  questions: Readonly<Record<string, NoulQuestion>>,
) {
  const { answers } = yield* systemOne(jev, state, { ...questions });
  return pipe(
    Rec.keys(questions),
    Arr.map((key): Noul => ({
      key,
      noul: pipe(
        Rec.get(answers, key),
        Option.map((answer) => answer.noul),
        Option.getOrElse(() => NO_ANSWER),
      ),
    })),
  );
});

/** @internal */
export const yesKeysOf = Effect.fn("yesKeysOf")(function* yesKeysOf(
  jev: Jev,
  state: JevState,
  questions: Readonly<Record<string, NoulQuestion>>,
) {
  const nouls = yield* noulsOf(jev, state, questions);
  return pipe(
    nouls,
    Arr.filter((answer) => answer.noul >= THRESHOLD),
    Arr.map((answer) => answer.key),
  );
});

export const questionsOf = (checks: Checks): Readonly<Record<string, NoulQuestion>> =>
  pipe(
    checks,
    Rec.map((check) => check.question),
  );

/** @internal */
export const failedOf = Effect.fn("failedOf")(function* failedOf(
  jev: Jev,
  state: JevState,
  checks: Checks,
) {
  const failed = yield* yesKeysOf(jev, state, questionsOf(checks));
  return pipe(
    failed,
    Arr.flatMap((key) => Option.toArray(Rec.get(checks, key))),
    Arr.map((check) => `- ${check.reason}`),
  );
});

export const checkOf = (question: NoulQuestion, reason: string): Check => ({
  question,
  reason,
  wholeFile: false,
});
