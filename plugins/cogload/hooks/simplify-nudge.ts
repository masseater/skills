import { succeeded } from "./artifact-review.ts";
import type { Outcome } from "./artifact-review.ts";
import { pluginName, readAtom, updateAtom } from "./engine.ts";
import { Array as Arr, Effect, Option } from "./vendor/effect.js";

export const SIMPLIFY = "/simplify";

const EDIT_TOOLS: readonly string[] = ["Edit", "MultiEdit", "Write", "NotebookEdit"];

export const afterEditCall = Effect.fn("afterEditCall")(function* afterEditCall(
  tool: string,
  outcome: Outcome,
) {
  if (Arr.contains(EDIT_TOOLS, tool) && succeeded(outcome)) {
    yield* updateAtom("edited", () => true);
  }
});

const simplifyRequest = (name: string): string =>
  `${name}: you changed files in this turn. Run ${SIMPLIFY} on those changes, apply what it finds, then end the turn.`;

export const simplifyBlock = Effect.fn("simplifyBlock")(function* simplifyBlock(isRepeat: boolean) {
  const wasEdited = yield* readAtom("edited");
  if (!wasEdited) {
    return Option.none<string>();
  }
  yield* updateAtom("edited", () => false);
  if (isRepeat) {
    return Option.none<string>();
  }
  const name = yield* pluginName();
  return Option.some(simplifyRequest(name));
});
