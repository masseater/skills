import type { EngineInterface, On, Register } from "claude-code";

import { resolveBashConfig } from "./bash-config.js";
import { bashOutput } from "./bash-hook.js";
import { resolveHookConfig } from "./compaction-config.js";
import { compactSession, shouldCompact } from "./compaction-hook.js";
import { Engine, log } from "./engine.js";
import type { EngineShape } from "./engine.js";
import { Effect, MutableRef, Option, Predicate, Record as Rec } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-register.env-read */
type EnvRead = () => Promise<string | undefined>;

const envReadsOf = (host: EngineInterface): Readonly<Record<string, EnvRead>> => ({
  OPENROUTER_API_KEY: () => host.env.get("OPENROUTER_API_KEY"),
  OPENROUTER_MODEL: () => host.env.get("OPENROUTER_MODEL"),
  CC_JEV_TEACHER_ALLOW_TRAINING: () => host.env.get("CC_JEV_TEACHER_ALLOW_TRAINING"),
  GITHUB_ACTIONS: () => host.env.get("GITHUB_ACTIONS"),
  CLAUDE_CODE_REMOTE: () => host.env.get("CLAUDE_CODE_REMOTE"),
});

const unset: EnvRead = () => Promise.resolve(Option.getOrUndefined(Option.none<string>()));

const engineOf = (host: EngineInterface): EngineShape => {
  const reads = envReadsOf(host);
  return {
    now: () => host.clock.now(),
    env: (name) => Option.getOrElse(Rec.get(reads, name), () => unset)(),
    fetch: (url, init) => host.http.fetch(url, init),
    sessionId: () => host.session.id(),
    sessionRoot: () => host.session.root(),
    messages: () => host.session.messages(),
    usage: () => host.session.usage(),
    compact: () => host.session.compact(),
    exists: (path) => host.fs.exists(path),
    read: (path) => host.fs.read(path),
    write: (path, text) => host.fs.write(path, text),
    log: (text): void => {
      host.ui.log(text);
    },
    toast: (text, timeoutMs): void => {
      host.ui.toast(text, { timeoutMs });
    },
  };
};

const run = <Value>(
  host: EngineInterface,
  effect: Effect.Effect<Value, never, Engine>,
): Promise<Value> => effect.pipe(Effect.provideService(Engine, engineOf(host)), Effect.runPromise);

const registerCompaction = (on: On, options: Readonly<Record<string, unknown>>): void => {
  const config = resolveHookConfig(options);
  const compacting = MutableRef.make(false);
  on("session.compact", (host, event, next) =>
    run(
      host,
      Effect.gen(function* sessionCompact() {
        const outcome = yield* compactSession(event.messages, config, options);
        if (outcome.kind === "compacted") {
          return { messages: [...outcome.messages] };
        }
        return yield* Effect.promise(() => next(event));
      }),
    ),
  );
  on("turn.complete", (host, event, next) =>
    run(
      host,
      Effect.gen(function* turnComplete() {
        if (MutableRef.get(compacting)) {
          return yield* Effect.promise(() => next(event));
        }
        const engine = yield* Engine;
        yield* Effect.gen(function* autoCompact() {
          const due = yield* shouldCompact(config);
          if (!due) {
            return;
          }
          MutableRef.set(compacting, true);
          yield* Effect.promise(() => engine.compact());
        }).pipe(
          Effect.catchDefect((cause) => log(`auto-compact skipped (${String(cause)})`)),
          Effect.ensuring(Effect.sync(() => MutableRef.set(compacting, false))),
        );
        return yield* Effect.promise(() => next(event));
      }),
    ),
  );
};

const registerBash = (on: On, options: Readonly<Record<string, unknown>>): void => {
  const config = resolveBashConfig(options);
  const archives = MutableRef.make<ReadonlySet<string>>(new Set());
  const context = {
    config,
    options,
    archives: (): ReadonlySet<string> => MutableRef.get(archives),
  };
  on("tool.call", { tool: "Bash" }, (host, event, next) =>
    run(
      host,
      Effect.gen(function* bashCall() {
        const answer = yield* Effect.promise(() => next(event));
        if (!Predicate.isString(event.command)) {
          return answer;
        }
        const call = { command: event.command, toolUseId: event.tool_use_id, answer };
        const trimmed = yield* bashOutput(call, context);
        if (Option.isSome(trimmed.archived)) {
          const path = trimmed.archived.value;
          MutableRef.update(archives, (paths): ReadonlySet<string> => new Set([...paths, path]));
        }
        return trimmed.answer;
      }),
    ),
  );
};

/** @hime5 cc-jev-pruner.hooks-register.register */
export const register: Register = (on, options) => {
  registerCompaction(on, options);
  registerBash(on, options);
};
