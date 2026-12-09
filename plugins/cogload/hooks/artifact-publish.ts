import { updateAtom } from "./engine.ts";
import { fieldsOf } from "./tool-input.ts";
import { Effect, Option, Predicate } from "./vendor/effect.js";

export const isPagePublish = (input: unknown): boolean => {
  const { action, asset } = fieldsOf(input);
  const isPublish = Option.match(Option.fromNullishOr(action), {
    onNone: () => true,
    onSome: (name) => name === "publish",
  });
  return isPublish && asset !== true;
};

/** @hime5 cogload.hooks.artifact-publish.outcome */
export interface Outcome {
  readonly deny?: unknown;
  readonly isError?: boolean | undefined;
}

export const succeeded = (outcome: Outcome): boolean =>
  Predicate.isUndefined(outcome.deny) && outcome.isError !== true;

export const afterArtifactCall = Effect.fn("afterArtifactCall")(function* afterArtifactCall(
  input: unknown,
  outcome: Outcome,
) {
  if (isPagePublish(input) && succeeded(outcome)) {
    yield* updateAtom("published", () => true);
  }
});
