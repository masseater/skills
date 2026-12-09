import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/** @hime5 cc-jev-pruner.jevgrep-evaluation-failed.failure-kinds */
export const FailureKinds = Schema.Enum({
  authentication: "authentication",
  requestLimit: "request-limit",
  provider: "provider",
  cancelled: "cancelled",
} as const);

export type FailureKind = typeof FailureKinds.Type;

export class EvaluationFailed extends taggedError<
  EvaluationFailed,
  { readonly brand: unique symbol }
>()("EvaluationFailed", {
  kind: FailureKinds,
  splitEligible: Schema.Boolean,
  message: Schema.String,
}) {}

export const failure = (kind: FailureKind, message: string): EvaluationFailed =>
  EvaluationFailed.make({ kind, splitEligible: false, message });
