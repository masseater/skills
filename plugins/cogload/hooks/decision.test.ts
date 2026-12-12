import { expect, test } from "claude-code/testing";

import { answersOf, gatewayFrom } from "./decision.js";
import type { Gateway } from "./decision.js";
import { Engine } from "./engine.js";
import type { EngineShape, EnvValues } from "./engine.js";
import { runTest } from "./kit.test.support.js";
import { Array as Arr, Effect, Option, pipe } from "./vendor/effect.js";

const NO_ENV: EnvValues = {};

const unused = (): never => {
  throw new Error("not used by gatewayFrom");
};

/** @hime5 cogload.hooks.decision.test.unused-cell */
const UNUSED_CELL = { read: unused, update: unused };

const engineWith = (env: EnvValues): EngineShape => ({
  pluginName: "cogload",
  now: unused,
  fetch: unused,
  env: () => Promise.resolve(env),
  commands: unused,
  messages: unused,
  storeGet: unused,
  storeSet: unused,
  state: {
    report: UNUSED_CELL,
    skills: UNUSED_CELL,
    shown: UNUSED_CELL,
    published: UNUSED_CELL,
    figureAsked: UNUSED_CELL,
  },
});

const gatewayWith = (
  env: EnvValues,
  options: Readonly<Record<string, unknown>>,
): Effect.Effect<Option.Option<Gateway>> =>
  gatewayFrom(options).pipe(Effect.provideService(Engine, engineWith(env)));

const expectGateway = Effect.fn("expectGateway")(function* expectGateway(
  env: EnvValues,
  options: Readonly<Record<string, unknown>>,
  expected: Option.Option<Gateway>,
) {
  const gateway = yield* gatewayWith(env, options);

  expect(gateway).toEqual(expected);
});

test("the Workers AI result is read from its envelope", () => {
  const body =
    '{"result":{"answers":{"s0":{"type":"choice","choice":"done","probabilities":{"done":0.9,"detail":0.1}}}}}';

  expect(answersOf(body)).toEqual(
    Option.some({ s0: { choice: "done", probabilities: { done: 0.9, detail: 0.1 } } }),
  );
});

test("a result without answers is no answer", () => {
  expect(answersOf('{"success":false}')).toEqual(Option.none());
  expect(answersOf("not json")).toEqual(Option.none());
});

/** @hime5 cogload.hooks.decision.test.case */
interface Case {
  readonly env: EnvValues;
  readonly options: Readonly<Record<string, unknown>>;
  readonly expected: Option.Option<Gateway>;
}

const expectCases = (cases: readonly Case[]): Effect.Effect<unknown> =>
  Effect.all(
    pipe(
      cases,
      Arr.map(({ env, options, expected }) => expectGateway(env, options, expected)),
    ),
    { concurrency: 1 },
  );

const BOTH_NEEDED: readonly Case[] = [
  { env: NO_ENV, options: {}, expected: Option.none() },
  {
    env: NO_ENV,
    options: { cloudflare_account_id: "a", cloudflare_api_token: " " },
    expected: Option.none(),
  },
  {
    env: NO_ENV,
    options: { cloudflare_account_id: " a ", cloudflare_api_token: "t" },
    expected: Option.some({ account: "a", token: "t", gateway: "default" }),
  },
  {
    env: NO_ENV,
    options: { cloudflare_account_id: "a", cloudflare_api_token: "t", cloudflare_ai_gateway: "g" },
    expected: Option.some({ account: "a", token: "t", gateway: "g" }),
  },
];

const FROM_ENV: EnvValues = {
  CLOUDFLARE_ACCOUNT_ID: "ea",
  CLOUDFLARE_API_TOKEN: "et",
  CLOUDFLARE_AI_GATEWAY: "eg",
};

const ENV_FILLS: readonly Case[] = [
  {
    env: FROM_ENV,
    options: {},
    expected: Option.some({ account: "ea", token: "et", gateway: "eg" }),
  },
  {
    env: FROM_ENV,
    options: { cloudflare_account_id: "a", cloudflare_api_token: "t" },
    expected: Option.some({ account: "a", token: "t", gateway: "eg" }),
  },
];

test("the gateway needs both the account and the token", () => runTest(expectCases(BOTH_NEEDED)));

test("the environment variables fill what the configuration leaves out", () =>
  runTest(expectCases(ENV_FILLS)));
