import { cacheRootEffect } from "@r_masseater/masseater-utils/plugin-kit";
import { Config, Duration, Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";

import { DEFAULT_CONTEXT } from "./plamo.ts";
import type { PlamoOptions } from "./plamo.ts";
import { Glossary } from "./schema.ts";

/** @hime5 plamo-ja.hooks.lib.config.default-url */
export const DEFAULT_URL = "http://127.0.0.1:8000";

/** @hime5 plamo-ja.hooks.lib.config.default-history-budget */
const DEFAULT_HISTORY_BUDGET = 8000;
/** @hime5 plamo-ja.hooks.lib.config.none */
const NONE = 0;
/** @hime5 plamo-ja.hooks.lib.config.timeout-minutes */
const TIMEOUT_MINUTES = 1;
/** @hime5 plamo-ja.hooks.lib.config.cache-segments */
const CACHE_SEGMENTS = ["plamo-ja"];

/** @hime5 plamo-ja.hooks.lib.config.trailing-one */
const TRAILING_ONE = -1;

const trimTrailingSlashes = (value: string): string => {
  let current = value;
  while (Str.endsWith("/")(current)) {
    current = Str.slice(NONE, TRAILING_ONE)(current);
  }
  return current;
};

/** @hime5 plamo-ja.hooks.lib.config.settings */
export interface Settings extends PlamoOptions {
  readonly historyBudget: number;
}

/** @hime5 plamo-ja.hooks.lib.config.auto-on */
export const autoOn = Config.String("PLAMO_JA_AUTO").pipe(
  Config.map((value) => value === "on"),
  Config.withDefault(false),
);

/** @hime5 plamo-ja.hooks.lib.config.server-command */
export const serverCommand = Config.option(Config.NonEmptyString("PLAMO_JA_SERVER_COMMAND"));

/** @hime5 plamo-ja.hooks.lib.config.url */
const url = Config.NonEmptyString("PLAMO_JA_URL").pipe(
  Config.map(trimTrailingSlashes),
  Config.orElse(() => Config.succeed(DEFAULT_URL)),
);

/** @hime5 plamo-ja.hooks.lib.config.form */
const form = Config.option(Config.Literals(["plain", "polite"], "PLAMO_JA_FORM")).pipe(
  Config.orElse(() => Config.succeed(Option.none())),
);

/** @hime5 plamo-ja.hooks.lib.config.history-budget */
const historyBudget = Config.Finite("PLAMO_JA_HISTORY_BUDGET").pipe(
  Config.map((budget) => Option.liftPredicate(budget, (value) => value > NONE)),
  Config.orElse(() => Config.succeed(Option.none<number>())),
  Config.map(Option.getOrElse(() => DEFAULT_HISTORY_BUDGET)),
);

const decodeGlossary = Schema.decodeUnknownEffect(Schema.fromJsonString(Glossary));

export const dataDirOf = Effect.fn("dataDirOf")(function* dataDirOf(
  explicit: Option.Option<string>,
) {
  const given = yield* Config.option(Config.NonEmptyString("CLAUDE_PLUGIN_DATA"));
  return yield* explicit.pipe(
    Option.orElse(() => given),
    Option.match({
      onNone: () => cacheRootEffect(CACHE_SEGMENTS),
      onSome: Effect.succeed,
    }),
  );
});

const glossaryIn = Effect.fn("glossaryIn")(function* glossaryIn(dataDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(dataDir, "glossary.json");
  if (!(yield* fs.exists(file))) {
    return [];
  }
  const text = yield* fs.readFileString(file);
  return yield* decodeGlossary(text);
});

/** @internal */
export const settingsIn = Effect.fn("settingsIn")(function* settingsIn(dataDir: string) {
  const glossary = yield* glossaryIn(dataDir);
  return {
    url: yield* url,
    context: DEFAULT_CONTEXT,
    glossary,
    form: yield* form,
    timeout: Duration.minutes(TIMEOUT_MINUTES),
    historyBudget: yield* historyBudget,
  } satisfies Settings;
});
