import type { ToolCallInput, ToolCallResult } from "claude-code";

import { afterArtifactCall, succeeded } from "./artifact-publish.js";
import { recordSkill } from "./skill-first.js";
import { fieldsOf } from "./tool-input.js";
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
  yield* Option.match(skillUsed(event, result), {
    onNone: () => Effect.void,
    onSome: recordSkill,
  });
});
