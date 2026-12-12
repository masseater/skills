import { Engine } from "./engine.js";
import type {
  JevBackend,
  Origin,
  Place,
} from "./vendor/_r_masseater/masseater-utils/plugin-kit.js";
import {
  Array as Arr,
  Effect,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "./vendor/effect.js";

export type {
  JevBackend,
  Origin,
  Place,
} from "./vendor/_r_masseater/masseater-utils/plugin-kit.js";

/** @hime5 cc-jev-pruner.hooks-backend.backend-env */
export interface BackendEnv {
  readonly OPENROUTER_API_KEY: string;
  readonly OPENROUTER_MODEL: string;
  readonly CC_JEV_TEACHER_ALLOW_TRAINING: string;
  readonly GITHUB_ACTIONS: string;
  readonly CLAUDE_CODE_REMOTE: string;
}

/** @hime5 cc-jev-pruner.hooks-backend.system-one-request */
export interface SystemOneRequest {
  readonly url: string;
  readonly method: "POST";
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

/** @hime5 cc-jev-pruner.hooks-backend.attribution-headers */
const ATTRIBUTION_HEADERS = {
  "HTTP-Referer": "https://github.com/masseater/cc-jev-teacher",
  "X-OpenRouter-Title": "cc-jev-teacher",
};
/** @hime5 cc-jev-pruner.hooks-backend.default-openrouter-model */
const DEFAULT_OPENROUTER_MODEL = "respan/span-01-lite";
/** @hime5 cc-jev-pruner.hooks-backend.text-state-prefix */
const TEXT_STATE_PREFIX = "respan/";
const ENV_NAMES: readonly (keyof BackendEnv)[] = [
  "OPENROUTER_API_KEY",
  "OPENROUTER_MODEL",
  "CC_JEV_TEACHER_ALLOW_TRAINING",
  "GITHUB_ACTIONS",
  "CLAUDE_CODE_REMOTE",
];
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

const decodeJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

export const jsonText = (value: unknown): string => Option.getOrElse(encodeJson(value), () => "");

export const jsonParsed = (text: string): Option.Option<unknown> => decodeJson(text);

export const placeOf = (env: Pick<BackendEnv, "GITHUB_ACTIONS" | "CLAUDE_CODE_REMOTE">): Place => {
  if (env.GITHUB_ACTIONS === "true") {
    return "ci";
  }
  if (env.CLAUDE_CODE_REMOTE === "true") {
    return "cloud";
  }
  return "local";
};

const dataCollection = (allowTraining: boolean): string => {
  if (allowTraining) {
    return "allow";
  }
  return "deny";
};

const firstOf = (values: readonly string[]): string =>
  Option.getOrElse(Arr.findFirst(values, Str.isNonEmpty), () => "");

const optionText = (options: Readonly<Record<string, unknown>>, key: string): string =>
  pipe(
    Rec.get(options, key),
    Option.filter((value) => Predicate.isString(value)),
    Option.getOrElse(() => ""),
  );

export const backendFrom = (
  options: Readonly<Record<string, unknown>>,
  env: BackendEnv,
  origin: Omit<Origin, "place">,
): JevBackend => {
  const model = firstOf([
    optionText(options, "openrouter_model"),
    env.OPENROUTER_MODEL,
    DEFAULT_OPENROUTER_MODEL,
  ]);
  const session = pipe(
    Option.liftPredicate(origin.sessionId, Str.isNonEmpty),
    Option.match({ onNone: () => ({}), onSome: (id) => ({ session_id: id }) }),
  );
  return {
    apiKey: firstOf([optionText(options, "openrouter_api_key"), env.OPENROUTER_API_KEY]),
    baseURL: "https://openrouter.ai/api",
    model,
    extra: {
      provider: { data_collection: dataCollection(env.CC_JEV_TEACHER_ALLOW_TRAINING === "1") },
      user: `${placeOf(env)}:${origin.project}:${origin.hook}`,
      ...session,
    },
    headers: ATTRIBUTION_HEADERS,
    textState: Str.startsWith(TEXT_STATE_PREFIX)(model),
  };
};

const sectionOf = ([key, value]: readonly [string, unknown]): string => {
  const text = pipe(
    Option.liftPredicate(value, Predicate.isString),
    Option.getOrElse(() => jsonText(value)),
  );
  return `## ${key}\n${text}`;
};

export const stateFor = (backend: JevBackend, state: object): object | string => {
  if (!backend.textState) {
    return state;
  }
  return pipe(
    Rec.toEntries({ ...state }),
    Arr.map((value) => sectionOf(value)),
    Arr.join("\n\n"),
  );
};

export const systemOneRequest = (
  backend: JevBackend,
  state: object,
  questions: unknown,
): SystemOneRequest => ({
  url: `${backend.baseURL}/v1/systemone`,
  method: "POST",
  headers: {
    ...backend.headers,
    authorization: `Bearer ${backend.apiKey}`,
    "content-type": "application/json",
  },
  body: jsonText({
    ...backend.extra,
    model: backend.model,
    state: stateFor(backend, state),
    questions,
  }),
});

export const envFrom = (read: (name: keyof BackendEnv) => string): BackendEnv => ({
  OPENROUTER_API_KEY: read("OPENROUTER_API_KEY"),
  OPENROUTER_MODEL: read("OPENROUTER_MODEL"),
  CC_JEV_TEACHER_ALLOW_TRAINING: read("CC_JEV_TEACHER_ALLOW_TRAINING"),
  GITHUB_ACTIONS: read("GITHUB_ACTIONS"),
  CLAUDE_CODE_REMOTE: read("CLAUDE_CODE_REMOTE"),
});

const projectOf = (root: string): string =>
  pipe(
    Str.split("/")(root),
    Arr.filter((value) => Str.isNonEmpty(value)),
    Arr.last,
    Option.getOrElse(() => ""),
  );

export const backendOf = Effect.fn("backendOf")(function* backendOf(
  options: Readonly<Record<string, unknown>>,
  hook: string,
) {
  const engine = yield* Engine;
  const reads = pipe(
    ENV_NAMES,
    Arr.map((name) =>
      Effect.map(
        Effect.promise(() => engine.env(name)),
        (value) => [name, Option.getOrElse(Option.fromUndefinedOr(value), () => "")] as const,
      ),
    ),
  );
  const values = yield* Effect.all(reads, { concurrency: "unbounded" });
  const read = new Map<string, string>(values);
  const env = envFrom((name) => Option.getOrElse(Option.fromUndefinedOr(read.get(name)), () => ""));
  const root = yield* Effect.promise(() => engine.sessionRoot());
  const sessionId = yield* Effect.promise(() => engine.sessionId());
  return backendFrom(options, env, { project: projectOf(root), hook, sessionId });
});
