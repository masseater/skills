import type { CommandInfo, HttpInit, HttpResponse, PluginState, SessionMessage } from "claude-code";

import { Array as Arr, Context, Effect, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.engine.env-values */
export interface EnvValues {
  readonly CLOUDFLARE_ACCOUNT_ID?: string | undefined;
  readonly CF_PERSONAL_ACCOUNT_ID?: string | undefined;
  readonly CLOUDFLARE_API_TOKEN?: string | undefined;
  readonly CF_PERSONAL_API_TOKEN?: string | undefined;
  readonly CLOUDFLARE_AI_GATEWAY?: string | undefined;
}

export type EnvName = keyof EnvValues;

export type CogloadState = PluginState["cogload"];

export interface Cell<Value> {
  readonly read: () => Promise<Value>;
  readonly update: (change: (value: Value) => Value) => Promise<Value>;
}

/** @hime5 cogload.hooks.engine.states */
export type States = { readonly [Name in keyof CogloadState]: Cell<CogloadState[Name]> };

/** @hime5 cogload.hooks.engine.engine-shape */
export interface EngineShape {
  readonly pluginName: string;
  readonly now: () => Promise<number>;
  readonly fetch: (url: string, init: HttpInit) => Promise<HttpResponse>;
  readonly env: () => Promise<EnvValues>;
  readonly commands: () => Promise<readonly CommandInfo[]>;
  readonly messages: () => Promise<readonly SessionMessage[]>;
  readonly storeGet: (key: string) => Promise<unknown>;
  readonly storeSet: (key: string, value: unknown) => Promise<unknown>;
  readonly state: States;
}

export class Engine extends Context.Service<Engine, EngineShape>()("cogload/hooks/engine") {}

export const now = Effect.fn("now")(function* now() {
  const engine = yield* Engine;
  return yield* Effect.promise(() => engine.now());
});

export const pluginName = Effect.fn("pluginName")(function* pluginName() {
  const engine = yield* Engine;
  return engine.pluginName;
});

export const readAtom = <Key extends keyof CogloadState>(
  key: Key,
): Effect.Effect<CogloadState[Key], never, Engine> =>
  Effect.gen(function* readCell() {
    const engine = yield* Engine;
    const cell: Cell<CogloadState[Key]> = engine.state[key];
    return yield* Effect.promise(() => cell.read());
  });

export const updateAtom = <Key extends keyof CogloadState>(
  key: Key,
  change: (value: CogloadState[Key]) => CogloadState[Key],
): Effect.Effect<CogloadState[Key], never, Engine> =>
  Effect.gen(function* updateCell() {
    const engine = yield* Engine;
    const cell: Cell<CogloadState[Key]> = engine.state[key];
    return yield* Effect.promise(() => cell.update(change));
  });

export const commandNames = Effect.fn("commandNames")(function* commandNames() {
  const engine = yield* Engine;
  const commands = yield* Effect.promise(() => engine.commands());
  return pipe(
    commands,
    Arr.map(({ name }) => name),
  );
});
