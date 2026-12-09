import type { CommandInfo, HttpResponse, On } from "claude-code";

import { Effect, Record as Rec, Schema } from "./vendor/effect.js";

/** @hime5 cogload.hooks.kit.test.support.options */
export const OPTIONS = {
  options: { cloudflare_account_id: "account", cloudflare_api_token: "token" },
};

/** @hime5 cogload.hooks.kit.test.support.ok-status */
const OK_STATUS = 200;
/** @hime5 cogload.hooks.kit.test.support.failed-status */
const FAILED_STATUS = 500;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

export const runTest = (effect: Effect.Effect<unknown>): Promise<unknown> =>
  Effect.runPromise(effect);

export const awaited = <Value>(start: () => Promise<Value>): Effect.Effect<Value> =>
  Effect.promise(start);

export const commandOf = (name: string): CommandInfo => ({
  name,
  description: "",
  source: "plugin",
});

/** @hime5 cogload.hooks.kit.test.support.absent */
const ABSENT: { readonly value?: undefined } = {};

export const nothing = (): { readonly value: undefined } => ({ value: ABSENT.value });

export const choiceAnswer = (choice: string, confidence: number): unknown => ({
  type: "choice",
  choice,
  probabilities: Rec.singleton(choice, confidence),
});

export const answeredWith = (
  answers: Readonly<Record<string, unknown>>,
): Promise<{ readonly value: HttpResponse }> =>
  encodeJson({ result: { answers } }).pipe(
    Effect.orDie,
    Effect.map((text) => ({ value: { ok: true, status: OK_STATUS, headers: {}, text } })),
    Effect.runPromise,
  );

export const failedCall = (): { readonly value: HttpResponse } => ({
  value: { ok: false, status: FAILED_STATUS, headers: {}, text: "" },
});

export const withoutHost = (on: On): void => {
  on("env.get", nothing);
  on("clock.now", () => ({ value: 0 }));
  on("store.get", nothing);
  on("store.set", nothing);
};
