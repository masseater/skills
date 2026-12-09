import { defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { HookOutput } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Console, Duration, Effect, Option, Ref, Schema, pipe } from "effect";
import { Digest } from "effect/crypto";

import {
  serverCommand,
  settingsIn,
  isActive,
  toolCall,
  renderLines,
  splitLines,
  translatableUnits,
  ensureServer,
  markIssued,
  rewriteMode,
  setRewriteMode,
  wasIssued,
  fieldTexts,
  translateToolInput,
  batchTranslator,
} from "./lib/index.ts";
import type { Settings, ToolCall as Call, RewriteMode, OnFailure } from "./lib/index.ts";

/** @hime5 plamo-ja.hooks.translate-tool-input.server-wait-seconds */
const SERVER_WAIT_SECONDS = 30;
/** @hime5 plamo-ja.hooks.translate-tool-input.server-wait */
const SERVER_WAIT = Duration.seconds(SERVER_WAIT_SECONDS);

/** @hime5 plamo-ja.hooks.translate-tool-input.resend */
const RESEND =
  "call the same tool again with exactly this input. plamo-ja lets an input it translated " +
  "through unchanged, so the second call goes through.";

/** @hime5 plamo-ja.hooks.translate-tool-input.unreachable */
const UNREACHABLE =
  "plamo-ja could not reach its PLaMo server, so it cannot translate this call. " +
  "Write the user-facing text of this call in Japanese yourself and call the tool again.";

/** @hime5 plamo-ja.hooks.translate-tool-input.promptless-tools */
const PROMPTLESS_TOOLS = new Set(["AskUserQuestion"]);

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
const asObject = Schema.decodeUnknownOption(Schema.Record(Schema.String, Schema.Unknown));

/** @hime5 plamo-ja.hooks.translate-tool-input.answer */
type Answer = HookOutput<"PreToolUse">;

const NOTHING: Answer = {};

/** @hime5 plamo-ja.hooks.translate-tool-input.translated */
interface Translated {
  readonly value: unknown;
  readonly json: string;
}

const deny = (reason: string): Effect.Effect<Answer> =>
  Effect.succeed({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: reason,
    },
  });

const untranslatedReason = (failed: readonly string[], json: string): string => {
  const lines = pipe(
    failed,
    Arr.map((en) => `- ${en}`),
    Arr.join("\n"),
  );
  return (
    `plamo-ja could not translate these lines into Japanese:\n${lines}\n` +
    "Call the same tool again with the input below, after rewriting only those lines " +
    `in Japanese yourself:\n${json}`
  );
};

const rewriteOutput = (call: Call, translated: Translated, mode: RewriteMode): Answer => ({
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    ...(PROMPTLESS_TOOLS.has(call.input.tool_name) && {
      permissionDecision: "allow",
      permissionDecisionReason: "plamo-ja translated the user-facing text into Japanese",
    }),
    ...Option.match(asObject(translated.value), {
      onNone: () => ({}),
      onSome: (updatedInput) => ({ updatedInput }),
    }),
    ...(mode === "unknown" && {
      additionalContext:
        "plamo-ja replaced the user-facing text of this call with a Japanese translation. " +
        "If the call ran, do not send it again. If it was refused because a hook changed its " +
        `input, ${RESEND}\n${translated.json}`,
    }),
  },
});

const recordingFailures =
  (failed: Ref.Ref<readonly string[]>): OnFailure =>
  (failure) => {
    const reported = Console.error(`plamo-ja: translation failed: ${String(failure.cause)}`);
    return Ref.update(failed, Arr.append(failure.en)).pipe(Effect.andThen(reported));
  };

const issued = Effect.fn("issued")(function* issued(call: Call, translated: Translated) {
  const sessionId = call.input.session_id;
  yield* markIssued(call.store, sessionId, fieldTexts(translated.value, call.paths));
  const mode = yield* rewriteMode(call.store, sessionId);
  if (mode === "refused") {
    return yield* deny(
      "plamo-ja translated the user-facing text into Japanese. Hooks cannot change this " +
        `call's input in this environment, so ${RESEND}\n${translated.json}`,
    );
  }
  return rewriteOutput(call, translated, mode);
});

const translatedCall = Effect.fn("translatedCall")(function* translatedCall(
  call: Call,
  settings: Settings,
) {
  const failed = yield* Ref.make<readonly string[]>([]);
  const batch = batchTranslator(
    { store: call.store, sessionId: call.input.session_id, settings },
    recordingFailures(failed),
  );
  const translation = yield* translateToolInput(call.input.tool_input, call.paths, (text) =>
    renderLines(splitLines(text), Option.none(), batch).pipe(Effect.map((done) => done.text)),
  );
  const json = yield* Effect.orDie(encodeJson(translation.value));
  const untranslated = yield* Ref.get(failed);
  if (Arr.isReadonlyArrayNonEmpty(untranslated)) {
    return yield* deny(untranslatedReason(untranslated, json));
  }
  if (!translation.changed) {
    return NOTHING;
  }
  return yield* issued(call, { value: translation.value, json });
});

const alreadyIssued = Effect.fn("alreadyIssued")(function* alreadyIssued(
  call: Call,
  texts: readonly string[],
) {
  const sessionId = call.input.session_id;
  if (!(yield* wasIssued(call.store, sessionId, texts))) {
    return false;
  }
  if ((yield* rewriteMode(call.store, sessionId)) === "unknown") {
    yield* setRewriteMode(call.store, sessionId, "refused");
  }
  return true;
});

const hasProse = (texts: readonly string[]): boolean =>
  pipe(
    texts,
    Arr.some((text) => Arr.isReadonlyArrayNonEmpty(translatableUnits(text))),
  );

const translatedWhenNeeded = Effect.fn("translatedWhenNeeded")(function* translatedWhenNeeded(
  call: Call,
) {
  const texts = fieldTexts(call.input.tool_input, call.paths);
  if ((yield* alreadyIssued(call, texts)) || !hasProse(texts)) {
    return NOTHING;
  }
  const settings = yield* settingsIn(call.store.dataDir);
  const command = yield* serverCommand;
  if (!(yield* ensureServer(settings.url, command, SERVER_WAIT))) {
    return yield* deny(UNREACHABLE);
  }
  return yield* translatedCall(call, settings);
});

/**
 * @hime5 plamo-ja.hooks.translate-tool-input.translate-tool-input-hook
 * @internal
 */
export const translateToolInputHook = defineHook({
  entry: import.meta.url,
  on: {
    PreToolUse: {
      tools: [
        "AskUserQuestion",
        "mcp__hearthbot__post_message",
        "mcp__hearthbot__edit_message",
        "mcp__hearthbot__update_progress_checklist",
      ],
    },
  },
  timeout: 300,
  run: (input) =>
    Effect.gen(function* translating() {
      const call = yield* toolCall(input);
      if (Option.isNone(call)) {
        return NOTHING;
      }
      if (!(yield* isActive(call.value.store, call.value.input.session_id))) {
        return NOTHING;
      }
      return yield* translatedWhenNeeded(call.value);
    }),
});

if (import.meta.main) {
  runHookWithServices(translateToolInputHook, {
    serviceName: "plamo-ja",
    services: Digest.layerWebCrypto,
  });
}
