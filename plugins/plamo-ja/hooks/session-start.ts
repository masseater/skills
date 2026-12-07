import { addContext, defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Duration, Effect, Option, Record as Rec } from "effect";
import { Digest } from "effect/crypto";

import { serverCommand, settingsIn } from "./lib/config.ts";
import { isActive, openStore } from "./lib/hook.ts";
import { pruneMessages } from "./lib/messages.ts";
import { ensureServer } from "./lib/server.ts";
import { TRANSLATED_FIELDS } from "./lib/tool-input.ts";

const REMINDER =
  "Japanese display mode (plamo-ja) is on for this session. Write every message to the user in plain, " +
  "complete English sentences, one sentence or list item per line, with code, paths and identifiers in " +
  "backticks. Hooks translate it into Japanese with a local model before the user sees it: your " +
  `terminal text and these tool inputs: ${Arr.join(Rec.keys(TRANSLATED_FIELDS), ", ")}. ` +
  "Everything else keeps its usual language: files, code comments, commit messages, PR titles and " +
  "bodies, and tool inputs not listed here (for example decision cards and thread titles), which are " +
  "not translated. When plamo-ja refuses one of these calls and hands you its input, call the tool again " +
  "with that input as it says. Read the user's Japanese directly. `/plamo-ja:do-display off` turns this off.";

const SERVER_DOWN =
  "Japanese display mode (plamo-ja) is on, but its PLaMo server is not running, so nothing is " +
  "translated. Write in the user's language as usual.";

const SERVER_WAIT_MINUTES = 1;
const SERVER_WAIT = Duration.minutes(SERVER_WAIT_MINUTES);

const contextOf = (up: boolean): string => {
  if (up) {
    return REMINDER;
  }
  return SERVER_DOWN;
};

/** @internal */
export const sessionStart = defineHook({
  entry: import.meta.url,
  on: { SessionStart: {} },
  timeout: 240,
  run: (input) =>
    Effect.gen(function* starting() {
      const store = yield* openStore(Option.none());
      yield* pruneMessages(store);
      if (!(yield* isActive(store, input.session_id))) {
        return {};
      }
      const settings = yield* settingsIn(store.dataDir);
      const command = yield* serverCommand;
      const up = yield* ensureServer(settings.url, command, SERVER_WAIT);
      return addContext("SessionStart", contextOf(up));
    }),
});

if (import.meta.main) {
  runHookWithServices(sessionStart, { serviceName: "plamo-ja", services: Digest.layerWebCrypto });
}
