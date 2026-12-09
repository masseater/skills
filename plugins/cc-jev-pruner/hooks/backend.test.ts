import { expect, test } from "claude-code/testing";

import {
  backendFrom,
  backendOf,
  jsonParsed,
  placeOf,
  stateFor,
  systemOneRequest,
} from "./backend.ts";
import type { BackendEnv } from "./backend.ts";
import { withEngine } from "./output.test.support.ts";
import { Effect, Option, Record as Rec } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-backend-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-backend-test.origin */
const ORIGIN = { project: "app", hook: "script-edit", sessionId: "s1" };
const EMPTY: BackendEnv = {
  OPENROUTER_API_KEY: "",
  OPENROUTER_MODEL: "",
  CC_JEV_TEACHER_ALLOW_TRAINING: "",
  GITHUB_ACTIONS: "",
  CLAUDE_CODE_REMOTE: "",
};
const CLOUD: BackendEnv = { ...EMPTY, CLAUDE_CODE_REMOTE: "true" };
/** @hime5 cc-jev-pruner.hooks-backend-test.keyed */
const KEYED = { openrouter_api_key: "or" };

test("the backend sends to OpenRouter with Span-01 Lite and data collection denied", () => {
  expect(backendFrom(KEYED, CLOUD, ORIGIN)).toEqual({
    apiKey: "or",
    baseURL: "https://openrouter.ai/api",
    model: "respan/span-01-lite",
    extra: {
      provider: { data_collection: "deny" },
      user: "cloud:app:script-edit",
      session_id: "s1",
    },
    headers: {
      "HTTP-Referer": "https://github.com/masseater/cc-jev-teacher",
      "X-OpenRouter-Title": "cc-jev-teacher",
    },
    textState: true,
  });
});

test("other models get structured state and training is allowed only when asked", () => {
  const backend = backendFrom(
    { ...KEYED, openrouter_model: "typesafe/jev-1.13" },
    { ...CLOUD, CC_JEV_TEACHER_ALLOW_TRAINING: "1" },
    { ...ORIGIN, sessionId: "" },
  );

  expect([backend.textState, backend.extra]).toEqual([
    false,
    { provider: { data_collection: "allow" }, user: "cloud:app:script-edit" },
  ]);
});

test("the place tells GitHub Actions, the cloud and a local machine apart", () => {
  expect([
    placeOf({ GITHUB_ACTIONS: "true", CLAUDE_CODE_REMOTE: "true" }),
    placeOf({ GITHUB_ACTIONS: "", CLAUDE_CODE_REMOTE: "true" }),
    placeOf({ GITHUB_ACTIONS: "", CLAUDE_CODE_REMOTE: "" }),
  ]).toEqual(["ci", "cloud", "local"]);
});

test("Respan models get the state as Markdown sections with the request's origin", () => {
  const backend = backendFrom(KEYED, CLOUD, ORIGIN);
  const request = systemOneRequest(backend, { goal: "ship", history: [ONE] }, { question: {} });

  expect([
    request.url,
    request.headers.authorization,
    Option.getOrNull(Rec.get(request.headers, "HTTP-Referer")),
    Option.getOrNull(jsonParsed(request.body)),
    stateFor(backend, { plain: "text" }),
  ]).toEqual([
    "https://openrouter.ai/api/v1/systemone",
    "Bearer or",
    "https://github.com/masseater/cc-jev-teacher",
    {
      provider: { data_collection: "deny" },
      user: "cloud:app:script-edit",
      session_id: "s1",
      model: "respan/span-01-lite",
      state: "## goal\nship\n\n## history\n[1]",
      questions: { question: {} },
    },
    "## plain\ntext",
  ]);
});

/** @hime5 cc-jev-pruner.hooks-backend-test.env */
const ENV: Readonly<Record<string, string>> = {
  OPENROUTER_API_KEY: "from-env",
  GITHUB_ACTIONS: "true",
};

const envOf = (name: string): Promise<string | undefined> =>
  Promise.resolve(Option.getOrUndefined(Rec.get(ENV, name)));

test("the plugin options win over the environment and the environment fills the rest", () =>
  Effect.gen(function* fromEngine() {
    const optioned = yield* backendOf(
      { openrouter_api_key: "from-option", openrouter_model: "typesafe/jev-1.13" },
      "compaction",
    );
    const fromEnv = yield* backendOf({ typesafe_api_key: "ts" }, "compaction");

    expect([optioned.apiKey, optioned.model, optioned.extra.user, fromEnv.apiKey]).toEqual([
      "from-option",
      "typesafe/jev-1.13",
      "ci:app:compaction",
      "from-env",
    ]);
  }).pipe(
    withEngine({ env: envOf, sessionRoot: () => Promise.resolve("/work/app") }),
    Effect.runPromise,
  ));
