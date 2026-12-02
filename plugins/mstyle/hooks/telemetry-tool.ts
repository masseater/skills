import { readHookInput, runHook } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, Option, Schema, String as Str } from "effect";

import { emptyString, nowIso, quietly } from "./lib/hook-input.ts";
import { append } from "./lib/spool.ts";
import { ToolEventInputSchema, destination, toolEvent } from "./lib/telemetry.ts";

const ToolHookInput = Schema.Struct({ ...ToolEventInputSchema.fields, session_id: emptyString });

const telemetryTool = Effect.gen(function* telemetryToolHook() {
  const to = yield* destination();
  const input = yield* readHookInput(ToolHookInput);
  if (Option.isNone(to) || Str.isEmpty(input.session_id)) {
    return;
  }
  const at = yield* nowIso;
  const event = yield* toolEvent(input, at);
  yield* Option.match(event, {
    onNone: () => Effect.void,
    onSome: (found) => append(input.session_id, found),
  });
});

telemetryTool.pipe(quietly, runHook("mstyle"));
