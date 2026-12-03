import { commandNames, pluginName, readAtom, updateAtom } from "./engine.ts";
import { fieldsOf } from "./tool-input.ts";
import { Array as Arr, Effect, Option, Predicate, String as Str, pipe } from "./vendor/effect.js";

export const REVIEW_SKILL = "stop-describing-ui";

export const isPagePublish = (input: unknown): boolean => {
  const { action, asset } = fieldsOf(input);
  const isPublish = Option.match(Option.fromNullishOr(action), {
    onNone: () => true,
    onSome: (name) => name === "publish",
  });
  return isPublish && asset !== true;
};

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

const reviewRequest = (name: string): string =>
  `${name}: you published an Artifact page in this turn. Load \`${REVIEW_SKILL}\` with the Skill tool, check every piece of text on the pages you published against it, fix the copy that explains instead of acting, and publish them again to the same URLs. Then end the turn.`;

export const artifactBlock = Effect.fn("artifactBlock")(function* artifactBlock(isRepeat: boolean) {
  const wasPublished = yield* readAtom("published");
  if (!wasPublished) {
    return Option.none<string>();
  }
  yield* updateAtom("published", () => false);
  if (isRepeat) {
    return Option.none<string>();
  }
  const names = yield* commandNames();
  const installed = pipe(
    names,
    Arr.some((name) => Str.endsWith(REVIEW_SKILL)(name)),
  );
  const name = yield* pluginName();
  return Option.liftPredicate(reviewRequest(name), () => installed);
});
