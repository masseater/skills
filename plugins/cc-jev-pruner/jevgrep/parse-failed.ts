import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class ParseFailed extends taggedError<ParseFailed, { readonly brand: unique symbol }>()(
  "ParseFailed",
  {},
) {}
