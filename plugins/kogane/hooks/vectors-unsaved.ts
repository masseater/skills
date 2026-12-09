import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class VectorsUnsaved extends taggedError<
  VectorsUnsaved,
  { readonly brand: unique symbol }
>()("VectorsUnsaved", { cause: Schema.Defect() }) {}
