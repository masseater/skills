import type { ToolCallInput, ToolCallResult } from "claude-code";

import { afterArtifactCall, succeeded } from "./artifact-review.ts";
import { afterEditCall } from "./simplify-nudge.ts";
import { recordSkill } from "./skill-first.ts";
import { fieldsOf } from "./tool-input.ts";
import { Effect, Option } from "./vendor/effect.js";

const skillUsed = (event: ToolCallInput, result: ToolCallResult): Option.Option<string> =>
  Option.filter(
    Option.fromNullishOr(fieldsOf(event).skill),
    () => event.tool === "Skill" && succeeded(result),
  );

export const afterToolCall = Effect.fn("afterToolCall")(function* afterToolCall(
  event: ToolCallInput,
  result: ToolCallResult,
) {
  if (event.tool === "Artifact") {
    yield* afterArtifactCall(event, result);
  }
  yield* afterEditCall(event.tool, result);
  yield* Option.match(skillUsed(event, result), {
    onNone: () => Effect.void,
    onSome: recordSkill,
  });
});
