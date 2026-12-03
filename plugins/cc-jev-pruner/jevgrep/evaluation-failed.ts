import { Schema } from "effect";

const taggedError = Schema.TaggedError;

const FailureKinds = Schema.Literals(["authentication", "request-limit", "provider", "cancelled"]);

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
