import { jevBackend, placeOf } from "@r_masseater/masseater-utils/plugin-kit";
import type { Origin } from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Config, Effect, Option, String as Str } from "effect";

/** @hime5 cc-jev-teacher.hooks-lib-backend.attribution-headers */
const ATTRIBUTION_HEADERS = {
  "HTTP-Referer": "https://github.com/masseater/cc-jev-teacher",
  "X-OpenRouter-Title": "cc-jev-teacher",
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
      attribution: ATTRIBUTION_HEADERS,
    },
    { ...origin, place: placeOf({ githubActions, remote }) },
  );
});
