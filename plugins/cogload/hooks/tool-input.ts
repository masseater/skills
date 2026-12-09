import { Option, Schema } from "./vendor/effect.js";

/** @hime5 cogload.hooks.tool-input.fields */
const Fields = Schema.Struct({
  action: Schema.optional(Schema.String),
  asset: Schema.optional(Schema.Boolean),
  skill: Schema.optional(Schema.String),
  file_path: Schema.optional(Schema.String),
  new_string: Schema.optional(Schema.String),
  content: Schema.optional(Schema.String),
  command: Schema.optional(Schema.String),
});

export type ToolFields = typeof Fields.Type;

const decodeFields = Schema.decodeUnknownOption(Fields);

export const fieldsOf = (input: unknown): ToolFields =>
  Option.getOrElse(decodeFields(input), (): ToolFields => ({}));
