import { Duration, Effect, Option, Schedule } from "effect";
import { ChildProcess } from "effect/process";

import { isServerUp } from "./plamo.ts";
import { installRuntime, isLocalUrl, startRuntime } from "./runtime.ts";

/** @hime5 plamo-ja.hooks.lib.server.poll-seconds */
const POLL_SECONDS = 1;
/** @hime5 plamo-ja.hooks.lib.server.poll */
const POLL = Duration.seconds(POLL_SECONDS);
/** @hime5 plamo-ja.hooks.lib.server.default-port */
const DEFAULT_PORT = "80";

const startCommand = Effect.fn("startCommand")(function* startCommand(command: string) {
  const child = yield* ChildProcess.make("sh", ["-c", command], {
    detached: true,
    extendEnv: true,
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
  });
  yield* Effect.asVoid(child.unref);
  return true;
}, Effect.scoped);

const portOf = (url: string): string => {
  const { port } = new URL(url);
  if (port === "") {
    return DEFAULT_PORT;
  }
  return port;
};

const startLocal = Effect.fn("startLocal")(function* startLocal(url: string) {
  if (!isLocalUrl(url)) {
    return false;
  }
  const runtime = yield* installRuntime().pipe(
    Effect.tapCause((cause) => Effect.logError(cause)),
    Effect.orElseSucceed(() => Option.none()),
  );
  if (Option.isNone(runtime)) {
    return false;
  }
  yield* startRuntime(runtime.value, portOf(url));
  return true;
});

const started = Effect.fn("started")(function* started(
  url: string,
  command: Option.Option<string>,
) {
  if (Option.isSome(command)) {
    return yield* startCommand(command.value);
  }
  return yield* startLocal(url);
});

/** @internal */
export const ensureServer = Effect.fn("ensureServer")(function* ensureServer(
  url: string,
  command: Option.Option<string>,
  wait: Duration.Duration,
) {
  if (yield* isServerUp(url)) {
    return true;
  }
  if (!(yield* started(url, command))) {
    return false;
  }
  const up = yield* Effect.delay(isServerUp(url), POLL).pipe(
    Effect.repeat({ schedule: Schedule.spaced(POLL), until: (isUp) => isUp }),
    Effect.timeoutOption(wait),
  );
  return Option.getOrElse(up, () => false);
});
