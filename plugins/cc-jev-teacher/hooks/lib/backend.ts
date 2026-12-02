import {
  Array as Arr,
  Config,
  Effect,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

export type Place = "ci" | "cloud" | "local";

export interface Origin {
  readonly place: Place;
  readonly project: string;
  readonly hook: string;
  readonly sessionId: string;
}

export interface JevSettings {
  readonly openRouterKey: string;
  readonly openRouterModel: string;
  readonly allowTraining: boolean;
}

export interface JevBackend {
  readonly apiKey: string;
  readonly baseURL: string;
  readonly model: string;
  readonly extra: Readonly<Record<string, unknown>>;
  readonly headers: Readonly<Record<string, string>>;
  readonly textState: boolean;
}

export interface PlaceEnv {
  readonly githubActions: string;
  readonly remote: string;
}

const ATTRIBUTION_HEADERS = {
  "HTTP-Referer": "https://github.com/masseater/cc-jev-teacher",
  "X-OpenRouter-Title": "cc-jev-teacher",
};
const DEFAULT_OPENROUTER_MODEL = "respan/span-01-lite";
const TEXT_STATE_PREFIX = "respan/";
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

export const placeOf = (env: PlaceEnv): Place => {
  if (env.githubActions === "true") {
    return "ci";
  }
  if (env.remote === "true") {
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

export const jevBackend = (settings: JevSettings, origin: Origin): JevBackend => {
  const model = pipe(
    Option.liftPredicate(settings.openRouterModel, Str.isNonEmpty),
    Option.getOrElse(() => DEFAULT_OPENROUTER_MODEL),
  );
  const session = pipe(
    Option.liftPredicate(origin.sessionId, Str.isNonEmpty),
    Option.match({ onNone: () => ({}), onSome: (id) => ({ session_id: id }) }),
  );
  return {
    apiKey: settings.openRouterKey,
    baseURL: "https://openrouter.ai/api",
    model,
    extra: {
      provider: { data_collection: dataCollection(settings.allowTraining) },
      user: `${origin.place}:${origin.project}:${origin.hook}`,
      ...session,
    },
    headers: ATTRIBUTION_HEADERS,
    textState: Str.startsWith(TEXT_STATE_PREFIX)(model),
  };
};

const sectionOf = ([key, value]: readonly [string, unknown]): string => {
  const text = pipe(
    Option.liftPredicate(value, Predicate.isString),
    Option.orElse(() => encodeJson(value)),
    Option.getOrElse(() => ""),
  );
  return `## ${key}\n${text}`;
};

export type JevState = Readonly<Record<string, string>>;

export const stateFor = (backend: JevBackend, state: JevState): JevState | string => {
  if (!backend.textState) {
    return state;
  }
  return pipe(Rec.toEntries(state), Arr.map(sectionOf), Arr.join("\n\n"));
};

const text = (name: string): Config.Config<string> =>
  Config.String(name).pipe(Config.withDefault(""));

const firstOf = (values: readonly string[]): string =>
  Option.getOrElse(Arr.findFirst(values, Str.isNonEmpty), () => "");

export const configBackend = Effect.fn("configBackend")(function* configBackend(
  origin: Omit<Origin, "place">,
) {
  const keys = yield* Config.all([
    text("CLAUDE_PLUGIN_OPTION_OPENROUTER_API_KEY"),
    text("OPENROUTER_API_KEY"),
  ]);
  const models = yield* Config.all([
    text("CLAUDE_PLUGIN_OPTION_OPENROUTER_MODEL"),
    text("OPENROUTER_MODEL"),
  ]);
  const [training, githubActions, remote] = yield* Config.all([
    text("CC_JEV_TEACHER_ALLOW_TRAINING"),
    text("GITHUB_ACTIONS"),
    text("CLAUDE_CODE_REMOTE"),
  ]);
  return jevBackend(
    {
      openRouterKey: firstOf(keys),
      openRouterModel: firstOf(models),
      allowTraining: training === "1",
    },
    { ...origin, place: placeOf({ githubActions, remote }) },
  );
});
