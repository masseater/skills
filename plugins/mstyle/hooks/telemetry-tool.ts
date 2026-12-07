import { defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import { Effect, Option } from "effect";

import { nowIso, quietly } from "./lib/hook-input.ts";
import { append } from "./lib/spool.ts";
import { destination, toolEvent } from "./lib/telemetry.ts";
import { fieldsOf } from "./lib/tool-call.ts";

/** @internal */
export const telemetryTool = defineHook({
  entry: import.meta.url,
  on: {
    PostToolUse: { matcher: "^(Read|Write|Edit|MultiEdit|NotebookEdit|Bash|Glob|Grep|Skill)$" },
  },
  timeout: 5,
  run: (input) =>
    Effect.gen(function* recording() {
      const to = yield* destination();
      if (Option.isNone(to)) {
        return;
      }
      const at = yield* nowIso;
      const event = yield* toolEvent(
        { tool_name: input.tool_name, tool_input: fieldsOf(input.tool_input), cwd: input.cwd },
        at,
      );
      yield* Option.match(event, {
        onNone: () => Effect.void,
        onSome: (found) => append(input.session_id, found),
      });
    }).pipe(quietly, Effect.as({})),
});

if (import.meta.main) {
  runHook(telemetryTool, "mstyle");
}
