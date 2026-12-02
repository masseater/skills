import { Option, Schema } from "effect";

export const TranslationPairSchema = Schema.Struct({ en: Schema.String, ja: Schema.String });

export type TranslationPair = typeof TranslationPairSchema.Type;

export const MessageStateSchema = Schema.Struct({
  fence: Schema.OptionFromNullOr(Schema.String),
  done: Schema.Record(Schema.String, Schema.String),
});

export type MessageState = typeof MessageStateSchema.Type;

export const emptyMessageState: MessageState = { fence: Option.none(), done: {} };

export const GlossaryEntrySchema = Schema.Struct({ source: Schema.String, target: Schema.String });

export type GlossaryEntry = typeof GlossaryEntrySchema.Type;

export const Glossary = Schema.Array(GlossaryEntrySchema);

const Choice = Schema.Struct({ message: Schema.Struct({ content: Schema.String }) });

export const Completion = Schema.Struct({ choices: Schema.NonEmptyArray(Choice) });
