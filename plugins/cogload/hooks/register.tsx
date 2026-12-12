import { atom, read, update } from "claude-code";
import type { EngineInterface, MatchedHook, Register } from "claude-code";

import { Engine } from "./engine.js";
import type { EngineShape, EnvValues, States } from "./engine.js";
import { withBodyRequest } from "./issue-reply.js";
import { EMPTY_REPORT } from "./report-state.js";
import { makeSeen, shortTextOf, shortenAnswer } from "./short-report.js";
import type { Seen } from "./short-report.js";
import { figurePrompt, recordSkill, toolDenial } from "./skill-first.js";
import { stopBlock } from "./stop.js";
import type { StopEvent } from "./stop.js";
import { FULL_BUTTON, PANE, currentReport, lineOf } from "./surface.js";
import { afterToolCall } from "./tool-calls.js";
import { Effect, Function as Fn, Option, Predicate } from "./vendor/effect.js";

/** @hime5 cogload.hooks.register.report */
const report = atom({ plugin: "cogload", key: "report" } as const, EMPTY_REPORT);
/** @hime5 cogload.hooks.register.skills */
const skills = atom({ plugin: "cogload", key: "skills" } as const, []);
/** @hime5 cogload.hooks.register.shown */
const shown = atom({ plugin: "cogload", key: "shown" } as const, {});
/** @hime5 cogload.hooks.register.published */
const published = atom({ plugin: "cogload", key: "published" } as const, false);
/** @hime5 cogload.hooks.register.figure-asked */
const figureAsked = atom({ plugin: "cogload", key: "figureAsked" } as const, false);

const statesOf = (host: EngineInterface): States => ({
  report: { read: () => read(host, report), update: (change) => update(host, report, change) },
  skills: { read: () => read(host, skills), update: (change) => update(host, skills, change) },
  shown: { read: () => read(host, shown), update: (change) => update(host, shown, change) },
  published: {
    read: () => read(host, published),
    update: (change) => update(host, published, change),
  },
  figureAsked: {
    read: () => read(host, figureAsked),
    update: (change) => update(host, figureAsked, change),
  },
});

const envOf = (host: EngineInterface): Promise<EnvValues> =>
  Effect.runPromise(
    Effect.all(
      {
        CLOUDFLARE_ACCOUNT_ID: Effect.promise(() => host.env.get("CLOUDFLARE_ACCOUNT_ID")),
        CF_PERSONAL_ACCOUNT_ID: Effect.promise(() => host.env.get("CF_PERSONAL_ACCOUNT_ID")),
        CLOUDFLARE_API_TOKEN: Effect.promise(() => host.env.get("CLOUDFLARE_API_TOKEN")),
        CF_PERSONAL_API_TOKEN: Effect.promise(() => host.env.get("CF_PERSONAL_API_TOKEN")),
        CLOUDFLARE_AI_GATEWAY: Effect.promise(() => host.env.get("CLOUDFLARE_AI_GATEWAY")),
      },
      { concurrency: "unbounded" },
    ),
  );

const engineOf = (host: EngineInterface): EngineShape => ({
  pluginName: host.plugin.name,
  now: () => host.clock.now(),
  fetch: (url, init) => host.http.fetch(url, init),
  env: () => envOf(host),
  commands: () => host.command.list(),
  messages: () => host.session.messages(),
  storeGet: (key) => host.store.get(key),
  storeSet: (key, value) => host.store.set(key, value),
  state: statesOf(host),
});

const run = <Value,>(
  host: EngineInterface,
  effect: Effect.Effect<Value, never, Engine>,
): Promise<Value> => effect.pipe(Effect.provideService(Engine, engineOf(host)), Effect.runPromise);

/** @hime5 cogload.hooks.register.options */
type Options = Readonly<Record<string, unknown>>;

/** @hime5 cogload.hooks.register.on-tool-call */
const onToolCall: MatchedHook<"tool.call", object> = (host, event, next) =>
  run(
    host,
    Effect.gen(function* toolCall() {
      const deny = yield* toolDenial(event.tool, event);
      if (Option.isSome(deny)) {
        return { deny: deny.value };
      }
      const result = yield* Effect.promise(() => next(event));
      yield* afterToolCall(event, result);
      return yield* withBodyRequest(event, result);
    }),
  );

/** @hime5 cogload.hooks.register.on-skill-prompt */
const onSkillPrompt: MatchedHook<"skill.prompt", object> = (host, event, next) =>
  run(
    host,
    Effect.andThen(
      recordSkill(event.skill),
      Effect.promise(() => next(event)),
    ),
  );

/** @hime5 cogload.hooks.register.on-prompt-submit */
const onPromptSubmit: MatchedHook<"prompt.submit", object> = (host, event, next) =>
  run(
    host,
    Effect.gen(function* promptSubmit() {
      const added = yield* figurePrompt(event.text);
      const context = Option.match(added, {
        onNone: () => event.context,
        onSome: (line) => [...(event.context ?? []), line],
      });
      return yield* Effect.promise(() => next({ ...event, context }));
    }),
  );

const stopped = <Result extends object>(
  options: Options,
  event: StopEvent,
  proceed: () => Promise<Result>,
): Effect.Effect<Result | (Result & { readonly block: string }), never, Engine> =>
  Effect.gen(function* stop() {
    const block = yield* stopBlock(options, event);
    const result = yield* Effect.promise(proceed);
    return Option.match(block, {
      onNone: () => result,
      onSome: (text) => ({ ...result, block: text }),
    });
  });

/** @hime5 cogload.hooks.register.message-event */
interface MessageEvent {
  readonly props: { readonly isSummary?: boolean | undefined; readonly text: string };
}

const shortProps = <Props extends MessageEvent["props"]>(
  seen: Seen,
  props: Props,
): Effect.Effect<Props, never, Engine> =>
  Effect.gen(function* assistantMessage() {
    if (props.isSummary === true) {
      return props;
    }
    const short = yield* shortTextOf(seen, props.text);
    return Option.match(short, {
      onNone: () => props,
      onSome: (text) => ({ ...props, text }),
    });
  });

/** @hime5 cogload.hooks.register.turn-event */
interface TurnEvent {
  readonly reason: string;
  readonly agentId?: string | undefined;
  readonly answer: string;
}

const turnCompleted = <Result,>(
  context: { readonly options: Options; readonly seen: Seen },
  event: TurnEvent,
  proceed: () => Promise<Result>,
): Effect.Effect<Result, never, Engine> =>
  Effect.gen(function* turnComplete() {
    const result = yield* Effect.promise(proceed);
    if (event.reason === "answer" && Predicate.isUndefined(event.agentId)) {
      yield* shortenAnswer(context.options, context.seen, event.answer);
    }
    return result;
  });

const pressedElsewhere = Fn.constVoid;

/** @hime5 cogload.hooks.register.on-above-prompt */
const onAbovePrompt: MatchedHook<"ui.render", { component: "AbovePrompt" }> = (host, event, next) =>
  run(
    host,
    Effect.gen(function* abovePrompt() {
      const current = yield* currentReport;
      if (event.props.hasSurvey || Option.isNone(current)) {
        return yield* Effect.promise(() => next(event));
      }
      const { Box, Button, Text } = host.ui.resolve(event);
      return (
        <Box>
          <Text>{lineOf(current.value)}</Text>
          <Button key={FULL_BUTTON} label="全文" onPress={pressedElsewhere} />
        </Box>
      );
    }),
  );

/** @hime5 cogload.hooks.register.on-full-press */
const onFullPress: MatchedHook<"ui.press", { element: typeof FULL_BUTTON }> = (host) =>
  run(
    host,
    Effect.as(
      Effect.promise(() => host.ui.open({ id: PANE, title: "全文" })),
      { element: FULL_BUTTON },
    ),
  );

/** @hime5 cogload.hooks.register.on-pane */
const onPane: MatchedHook<"ui.render", { component: "Pane"; requestId: typeof PANE }> = (
  host,
  event,
) =>
  run(
    host,
    Effect.gen(function* pane() {
      const { Box, Text } = host.ui.resolve(event);
      const current = yield* currentReport;
      const full = Option.match(current, { onNone: () => "", onSome: ({ full: text }) => text });
      return (
        <Box flexDirection="column">
          <Text>{full}</Text>
        </Box>
      );
    }),
  );

/** @hime5 cogload.hooks.register.register */
export const register: Register = (on, options) => {
  const seen = makeSeen();
  on("tool.call", onToolCall);
  on("skill.prompt", onSkillPrompt);
  on("prompt.submit", onPromptSubmit);
  on("classic.Stop", (host, event, next) =>
    run(
      host,
      stopped(options, event, () => next(event)),
    ),
  );
  on("ui.render", { component: "AssistantMessage" }, (host, event, next) =>
    run(
      host,
      Effect.flatMap(shortProps(seen, event.props), (props) =>
        Effect.promise(() => next({ ...event, props })),
      ),
    ),
  );
  on("turn.complete", (host, event, next) =>
    run(
      host,
      turnCompleted({ options, seen }, event, () => next(event)),
    ),
  );
  on("ui.render", { component: "AbovePrompt" }, onAbovePrompt);
  on("ui.press", { element: FULL_BUTTON }, onFullPress);
  on("ui.render", { component: "Pane", requestId: PANE }, onPane);
};
