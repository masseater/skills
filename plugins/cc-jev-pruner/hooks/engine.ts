import type {
  HttpInit,
  HttpResponse,
  SessionCompactResult,
  SessionMessage,
  SessionUsage,
} from "claude-code";

import { Context, Effect } from "./vendor/effect.js";

export interface EngineShape {
  readonly now: () => Promise<number>;
  readonly env: (name: string) => Promise<string | undefined>;
  readonly fetch: (url: string, init: HttpInit) => Promise<HttpResponse>;
  readonly sessionId: () => Promise<string>;
  readonly sessionRoot: () => Promise<string>;
  readonly messages: () => Promise<readonly SessionMessage[]>;
  readonly usage: () => Promise<SessionUsage>;
  readonly compact: () => Promise<SessionCompactResult>;
  readonly exists: (path: string) => Promise<boolean>;
  readonly read: (path: string) => Promise<string>;
  readonly write: (path: string, text: string) => Promise<void>;
  readonly log: (text: string) => void;
  readonly toast: (text: string, timeoutMs: number) => void;
}

export class Engine extends Context.Service<Engine, EngineShape>()("cc-jev-pruner/hooks/engine") {}

export const now = Effect.fn("now")(function* now() {
  const engine = yield* Engine;
  return yield* Effect.promise(() => engine.now());
});

export const envValue = Effect.fn("envValue")(function* envValue(name: string) {
  const engine = yield* Engine;
  return yield* Effect.promise(() => engine.env(name));
});

const shown = (show: () => void): Effect.Effect<void> =>
  Effect.ignore(Effect.try({ try: show, catch: String }));

export const log = Effect.fn("log")(function* log(text: string) {
  const engine = yield* Engine;
  yield* shown(() => {
    engine.log(text);
  });
});

export const toast = Effect.fn("toast")(function* toast(text: string, timeoutMs: number) {
  const engine = yield* Engine;
  yield* shown(() => {
    engine.toast(text, timeoutMs);
  });
});

export const notify = Effect.fn("notify")(function* notify(text: string, timeoutMs: number) {
  const engine = yield* Engine;
  yield* shown(() => {
    engine.log(text);
  });
  yield* shown(() => {
    engine.toast(text, timeoutMs);
  });
});

export const sessionMessages = Effect.fn("sessionMessages")(function* sessionMessages() {
  const engine = yield* Engine;
  return yield* Effect.promise(() => engine.messages());
});
