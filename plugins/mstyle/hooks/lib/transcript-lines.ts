import { Schema } from "effect";

const ToolUse = Schema.Struct({
  type: Schema.Literal("tool_use"),
  id: Schema.String,
  name: Schema.Literal("Skill"),
  input: Schema.Struct({ skill: Schema.String }),
});
export const decodeToolUse = Schema.decodeUnknownOption(ToolUse);

const AssistantLineSchema = Schema.Struct({
  type: Schema.Literal("assistant"),
  message: Schema.Struct({ content: Schema.Array(Schema.Unknown) }),
});

const TextBlock = Schema.Struct({ type: Schema.Literal("text"), text: Schema.String });
export const decodeTextBlock = Schema.decodeUnknownOption(TextBlock);

const MessageContent = Schema.Union([Schema.String, Schema.Array(Schema.Unknown)]);

const MetaLineSchema = Schema.Struct({
  type: Schema.Literal("user"),
  isMeta: Schema.Literal(true),
  uuid: Schema.String,
  sourceToolUseID: Schema.String,
  message: Schema.Struct({ content: MessageContent }),
});

const Preserved = Schema.Struct({ uuids: Schema.Array(Schema.String) });

const CompactMetadata = Schema.Struct({ preservedMessages: Schema.optionalKey(Preserved) });

const BoundaryLineSchema = Schema.Struct({
  type: Schema.Literal("system"),
  subtype: Schema.Literal("compact_boundary"),
  compactMetadata: Schema.optionalKey(CompactMetadata),
});

const ReattachedSkillsSchema = Schema.Struct({
  type: Schema.Literal("invoked_skills"),
  skills: Schema.Array(Schema.Struct({ name: Schema.String, content: Schema.String })),
});

const HookContextSchema = Schema.Struct({
  type: Schema.Literal("hook_additional_context"),
  content: Schema.Array(Schema.String),
});

const AttachmentLine = Schema.Struct({
  type: Schema.Literal("attachment"),
  uuid: Schema.String,
  attachment: Schema.Union([ReattachedSkillsSchema, HookContextSchema]),
});

const TranscriptLine = Schema.Union([
  AssistantLineSchema,
  MetaLineSchema,
  BoundaryLineSchema,
  AttachmentLine,
]);

export type Line = typeof TranscriptLine.Type;

export const decodeLine = Schema.decodeUnknownOption(Schema.fromJsonString(TranscriptLine));

export type AssistantLine = typeof AssistantLineSchema.Type;
export type MetaLine = typeof MetaLineSchema.Type;
export type BoundaryLine = typeof BoundaryLineSchema.Type;
export type ReattachedSkills = typeof ReattachedSkillsSchema.Type;
export type HookContext = typeof HookContextSchema.Type;
