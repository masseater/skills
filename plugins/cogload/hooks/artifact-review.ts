import { commandNames, pluginName, readAtom, updateAtom } from "./engine.js";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.artifact-review.review-skill */
export const REVIEW_SKILL = "stop-describing-ui";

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
