import { readHookInput, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import {
  Array as Arr,
  Console,
  Duration,
  Effect,
  Option,
  Record as Rec,
  Ref,
  Schema,
} from "effect";

import { serverCommand, settingsIn } from "./lib/config.ts";
import type { Settings } from "./lib/config.ts";
import { ToolInput, emit, isActive, openStore } from "./lib/hook.ts";
import { renderLines, splitLines, translatableUnits } from "./lib/render.ts";
import { ensureServer } from "./lib/server.ts";
import type { RewriteMode, Store } from "./lib/store.ts";
import { fieldTexts, translateToolInput, TRANSLATED_FIELDS } from "./lib/tool-input.ts";
import { batchTranslator } from "./lib/translator.ts";
import { markIssued, rewriteMode, setRewriteMode, wasIssued } from "./lib/store.ts";

const SERVER_WAIT = Duration.seconds(30);

const RESEND =
  "call the same tool again with exactly this input. plamo-ja lets an input it translated " +
  "through unchanged, so the second call goes through.";

const UNREACHABLE =
  "plamo-ja could not reach its PLaMo server, so it cannot translate this call. " +
  "Write the user-facing text of this call in Japanese yourself and call the tool again.";

const PROMPTLESS_TOOLS = new Set(["AskUserQuestion"]);

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

type Input = typeof ToolInput.Type;

interface Call {
  readonly input: Input;
  readonly paths: readonly string[];
  readonly store: Store;
}

const deny = (reason: string) =>
  emit({
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: reason,
  });

const untranslatedReason = (failed: readonly string[], json: string): string =>
  `plamo-ja could not translate these lines into Japanese:\n${Arr.join(
    Arr.map(failed, (en) => `- ${en}`),
    "\n",
  )}\nCall the same tool again with the input below, after rewriting only those lines ` +
  `in Japanese yourself:\n${json}`;

const rewriteOutput = (call: Call, value: unknown, mode: RewriteMode, json: string) => ({
  hookEventName: "PreToolUse",
  ...(PROMPTLESS_TOOLS.has(call.input.tool_name) && {
    permissionDecision: "allow",
    permissionDecisionReason: "plamo-ja translated the user-facing text into Japanese",
  }),
  updatedInput: value,
  ...(mode === "unknown" && {
    additionalContext:
      "plamo-ja replaced the user-facing text of this call with a Japanese translation. " +
      "If the call ran, do not send it again. If it was refused because a hook changed its " +
      `input, ${RESEND}\n${json}`,
  }),
});

const translatedCall = Effect.fn("translatedCall")(function* translatedCall(
  call: Call,
  settings: Settings,
) {
  const failed = yield* Ref.make<readonly string[]>([]);
  const batch = batchTranslator(
    { store: call.store, sessionId: call.input.session_id, settings },
    (failure) =>
      Ref.update(failed, Arr.append(failure.en)).pipe(
        Effect.andThen(Console.error(`plamo-ja: translation failed: ${String(failure.cause)}`)),
      ),
  );
  const { value, changed } = yield* translateToolInput(call.input.tool_input, call.paths, (text) =>
    renderLines(splitLines(text), Option.none(), batch).pipe(Effect.map((done) => done.text)),
  );
  const json = yield* Effect.orDie(encodeJson(value));
  const untranslated = yield* Ref.get(failed);
  if (Arr.isReadonlyArrayNonEmpty(untranslated)) {
    return yield* deny(untranslatedReason(untranslated, json));
  }
  if (!changed) {
    return;
  }
  const sessionId = call.input.session_id;
  yield* markIssued(call.store, sessionId, fieldTexts(value, call.paths));
  const mode = yield* rewriteMode(call.store, sessionId);
  if (mode === "refused") {
    return yield* deny(
      "plamo-ja translated the user-facing text into Japanese. Hooks cannot change this " +
        `call's input in this environment, so ${RESEND}\n${json}`,
    );
  }
  yield* emit(rewriteOutput(call, value, mode, json));
});

const translatedWhenNeeded = Effect.fn("translatedWhenNeeded")(function* translatedWhenNeeded(
  call: Call,
) {
  const sessionId = call.input.session_id;
  const texts = fieldTexts(call.input.tool_input, call.paths);
  if (yield* wasIssued(call.store, sessionId, texts)) {
    if ((yield* rewriteMode(call.store, sessionId)) === "unknown") {
      yield* setRewriteMode(call.store, sessionId, "refused");
    }
    return;
  }
  if (!Arr.some(texts, (text) => Arr.isReadonlyArrayNonEmpty(translatableUnits(text)))) {
    return;
  }
  const settings = yield* settingsIn(call.store.dataDir);
  const command = yield* serverCommand;
  if (!(yield* ensureServer(settings.url, command, SERVER_WAIT))) {
    return yield* deny(UNREACHABLE);
  }
  yield* translatedCall(call, settings);
});

runHook("plamo-ja")(
  Effect.gen(function* translateToolInputHook() {
    const input = yield* readHookInput(ToolInput);
    const paths = Rec.get(TRANSLATED_FIELDS, input.tool_name);
    if (Option.isNone(paths)) {
      return;
    }
    const store = yield* openStore(Option.none());
    if (!(yield* isActive(store, input.session_id))) {
      return;
    }
    yield* translatedWhenNeeded({ input, paths: paths.value, store });
  }),
);
