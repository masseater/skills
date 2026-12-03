import { artifactBlock } from "./artifact-review.ts";
import { simplifyBlock } from "./simplify-nudge.ts";
import { sourceBlock } from "./source-check.ts";
import { Array as Arr, Effect, Option } from "./vendor/effect.js";

export type Options = Readonly<Record<string, unknown>>;

export interface StopEvent {
  readonly stop_hook_active: boolean;
  readonly last_assistant_message?: string | undefined;
}

const joined = (blocks: readonly Option.Option<string>[]): Option.Option<string> =>
  Arr.match(Arr.getSomes(blocks), {
    onEmpty: () => Option.none<string>(),
    onNonEmpty: (found) => Option.some(Arr.join(found, "\n")),
  });

export const stopBlock = Effect.fn("stopBlock")(function* stopBlock(
  options: Options,
  event: StopEvent,
) {
  const artifact = yield* artifactBlock(event.stop_hook_active);
  const simplify = yield* simplifyBlock(event.stop_hook_active);
  if (event.stop_hook_active) {
    return joined([artifact, simplify]);
  }
  const lastAnswer = Option.fromNullishOr(event.last_assistant_message);
  const source = yield* sourceBlock(options, lastAnswer);
  return joined([artifact, simplify, source]);
});
