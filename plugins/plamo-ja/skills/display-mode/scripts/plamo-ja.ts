import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Console, Duration, Effect, Option, Runtime, Schema } from "effect";
import { Command, Flag } from "effect/cli";
import { Digest } from "effect/crypto";

import { serverCommand, settingsIn } from "#/hooks/lib/config.ts";
import { isActive, openStore } from "#/hooks/lib/hook.ts";
import { isServerUp } from "#/hooks/lib/plamo.ts";
import { installRuntime } from "#/hooks/lib/runtime.ts";
import { ensureServer } from "#/hooks/lib/server.ts";
import { clearHistory, setOn } from "#/hooks/lib/store.ts";

/** @hime5 plamo-ja.display-mode.plamo-ja.version */
const VERSION = "0.0.0";
/** @hime5 plamo-ja.display-mode.plamo-ja.server-wait-minutes */
const SERVER_WAIT_MINUTES = 1;
/** @hime5 plamo-ja.display-mode.plamo-ja.server-wait */
const SERVER_WAIT = Duration.minutes(SERVER_WAIT_MINUTES);
/** @hime5 plamo-ja.display-mode.plamo-ja.unsupported */
const UNSUPPORTED = 1;

const taggedError = Schema.TaggedError;

class Unsupported extends taggedError<Unsupported, { readonly brand: unique symbol }>()(
  "Unsupported",
  { message: Schema.String },
) {
  public override readonly [Runtime.errorExitCode] = UNSUPPORTED;
}

/** @hime5 plamo-ja.display-mode.plamo-ja.session-flags */
const sessionFlags = {
  session: Flag.String("session").pipe(Flag.withDescription("The Claude Code session ID")),
  data: Flag.Directory("data").pipe(
    Flag.withDescription("The plamo-ja data directory"),
    Flag.optional,
  ),
};

/** @hime5 plamo-ja.display-mode.plamo-ja.session */
interface Session {
  readonly session: string;
  readonly data: Option.Option<string>;
}

const turnedOnMessage = (url: string, up: boolean): string => {
  if (up) {
    return `Japanese display mode is on. PLaMo server: ${url}`;
  }
  return (
    `Japanese display mode is on, but no PLaMo server answers at ${url}. ` +
    "Text is shown in English until one starts. Run `plamo-ja.ts install` to see why the bundled " +
    "server could not start, or set PLAMO_JA_SERVER_COMMAND or PLAMO_JA_URL."
  );
};

const turnOn = Effect.fn("turnOn")(function* turnOn({ session, data }: Session) {
  const store = yield* openStore(data);
  yield* setOn(store, session, true);
  const settings = yield* settingsIn(store.dataDir);
  const command = yield* serverCommand;
  const up = yield* ensureServer(settings.url, command, SERVER_WAIT);
  yield* Console.log(turnedOnMessage(settings.url, up));
});

const turnOff = Effect.fn("turnOff")(function* turnOff({ session, data }: Session) {
  const store = yield* openStore(data);
  yield* setOn(store, session, false);
  yield* Console.log("Japanese display mode is off.");
});

const reset = Effect.fn("reset")(function* reset({ session, data }: Session) {
  const store = yield* openStore(data);
  yield* clearHistory(store, session);
  yield* Console.log("Translation history cleared.");
});

const upOrDown = (up: boolean): string => {
  if (up) {
    return "up";
  }
  return "down";
};

const onOrOff = (on: boolean): string => {
  if (on) {
    return "on";
  }
  return "off";
};

const status = Effect.fn("status")(function* status({ session, data }: Session) {
  const store = yield* openStore(data);
  const settings = yield* settingsIn(store.dataDir);
  const up = yield* isServerUp(settings.url);
  const active = yield* isActive(store, session);
  yield* Console.log(`mode: ${onOrOff(active)}\nserver: ${settings.url} (${upOrDown(up)})`);
});

const install = Effect.fn("install")(function* install() {
  const runtime = yield* installRuntime();
  return yield* Option.match(runtime, {
    onNone: () =>
      Effect.fail(
        Unsupported.make({
          message: `No llama-server build is pinned for ${process.platform}-${process.arch}.`,
        }),
      ),
    onSome: (ready) => Console.log(`PLaMo runtime is ready in ${ready.root}`),
  });
});

/** @hime5 plamo-ja.display-mode.plamo-ja.command */
const command = Command.make("plamo-ja").pipe(
  Command.withSubcommands([
    Command.make("on", sessionFlags, turnOn),
    Command.make("off", sessionFlags, turnOff),
    Command.make("reset", sessionFlags, reset),
    Command.make("status", sessionFlags, status),
    Command.make("install", {}, install),
  ]),
);

command.pipe(
  Command.run({ version: VERSION }),
  runMainWith({ serviceName: "plamo-ja", services: Digest.layerWebCrypto }),
);
