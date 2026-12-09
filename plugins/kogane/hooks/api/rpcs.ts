import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

import { SuggestFailed } from "./suggest-failed.ts";

/** @hime5 kogane.hooks-api-rpcs.kind */
export const Kinds = Schema.Enum({
  workspace: "workspace",
  dependency: "dependency",
} as const);

export type Kind = typeof Kinds.Type;

/** @hime5 kogane.hooks-api-rpcs.suggestion-schema */
const SuggestionSchema = Schema.Struct({
  kind: Kinds,
  name: Schema.String,
  root: Schema.String,
  directory: Schema.String,
  description: Schema.String,
  score: Schema.Finite,
});

export type Suggestion = typeof SuggestionSchema.Type;

/** @internal */
export class KoganeRpcs extends RpcGroup.make(
  Rpc.make("Suggest", {
    payload: { directory: Schema.String, prompt: Schema.String },
    success: Schema.Array(SuggestionSchema),
    error: SuggestFailed,
  }),
) {}
