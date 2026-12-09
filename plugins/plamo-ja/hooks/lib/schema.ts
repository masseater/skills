import { Option, Schema } from "effect";

/** @hime5 plamo-ja.hooks.lib.schema.translation-pair-schema */
export const TranslationPairSchema = Schema.Struct({ en: Schema.String, ja: Schema.String });

export type TranslationPair = typeof TranslationPairSchema.Type;

/** @hime5 plamo-ja.hooks.lib.schema.message-state-schema */
export const MessageStateSchema = Schema.Struct({
  fence: Schema.OptionFromNullOr(Schema.String),
  done: Schema.Record(Schema.String, Schema.String),
});

export type MessageState = typeof MessageStateSchema.Type;

export const emptyMessageState: MessageState = { fence: Option.none(), done: {} };

/** @hime5 plamo-ja.hooks.lib.schema.glossary-entry-schema */
export const GlossaryEntrySchema = Schema.Struct({ source: Schema.String, target: Schema.String });

export type GlossaryEntry = typeof GlossaryEntrySchema.Type;

/** @hime5 plamo-ja.hooks.lib.schema.glossary */
export const Glossary = Schema.Array(GlossaryEntrySchema);

/** @hime5 plamo-ja.hooks.lib.schema.choice */
const Choice = Schema.Struct({ message: Schema.Struct({ content: Schema.String }) });

/** @hime5 plamo-ja.hooks.lib.schema.completion */
export const Completion = Schema.Struct({ choices: Schema.NonEmptyArray(Choice) });
