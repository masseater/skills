import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

import { textOf } from "./telemetry.ts";
import type { Target, TelemetryEvent } from "./telemetry.ts";

/** @hime5 mstyle.hooks.lib.transcript-events.suggestion */
const SUGGESTION = /^(?<source>[a-z0-9-]+)（[^）]*）: (?<names>.+)$/u;
/** @hime5 mstyle.hooks.lib.transcript-events.name-separator */
const NAME_SEPARATOR = /[,、]\s*/u;

const suggestionOf = (content: string): Option.Option<TelemetryEvent> =>
  pipe(
    Str.split("\n")(content),
    Arr.head,
    Option.flatMap((first) => Option.fromNullishOr(SUGGESTION.exec(first))),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.map((groups): TelemetryEvent => ({
      kind: "suggested",
      source: textOf(groups["source"]),
      names: pipe(
        textOf(groups["names"]),
        Str.split(NAME_SEPARATOR),
        Arr.map(Str.trim),
        Arr.filter(Str.isNonEmpty),
      ),
    })),
  );

/** @hime5 mstyle.hooks.lib.transcript-events.unknown-list */
const UnknownList = Schema.Array(Schema.Unknown);
const decodeList = Schema.decodeUnknownOption(Schema.fromJsonString(UnknownList));

const contentLines = (value: unknown): readonly string[] => {
  if (Arr.isArray(value)) {
    return pipe(
      value,
      Arr.map((item) => textOf(item)),
    );
  }
  const raw = textOf(value);
  return pipe(
    decodeList(raw),
    Option.map((items) =>
      pipe(
        items,
        Arr.map((item) => textOf(item)),
      ),
    ),
    Option.getOrElse(() => [raw]),
  );
};

/** @hime5 mstyle.hooks.lib.transcript-events.no-text */
const noText = Effect.succeed("");
/** @hime5 mstyle.hooks.lib.transcript-events.no-items */
const noItems = Effect.succeed([]);
/** @hime5 mstyle.hooks.lib.transcript-events.unknown-default */
const unknownDefault = Schema.Unknown.pipe(Schema.withDecodingDefaultKey(noText));
/** @hime5 mstyle.hooks.lib.transcript-events.list-default */
const listDefault = UnknownList.pipe(Schema.withDecodingDefaultKey(noItems));

/** @hime5 mstyle.hooks.lib.transcript-events.attachment-schema */
const AttachmentSchema = Schema.Struct({
  type: Schema.String,
  names: listDefault,
  files: listDefault,
  hookEvent: unknownDefault,
  command: unknownDefault,
  content: unknownDefault,
});

type Attachment = typeof AttachmentSchema.Type;

/** @hime5 mstyle.hooks.lib.transcript-events.attachment-line */
const AttachmentLine = Schema.Struct({
  type: Schema.Literal("attachment"),
  attachment: AttachmentSchema,
}).pipe(Schema.fromJsonString);

const decodeAttachment = Schema.decodeUnknownOption(AttachmentLine);

/** @hime5 mstyle.hooks.lib.transcript-events.file-entry */
const FileEntry = Schema.Struct({ path: Schema.String });
const decodeFile = Schema.decodeUnknownOption(FileEntry);

const hookEvents = (attachment: Attachment): readonly TelemetryEvent[] => {
  const hook: TelemetryEvent = {
    kind: "hook",
    hookEvent: textOf(attachment.hookEvent),
    type: attachment.type,
    command: textOf(attachment.command),
  };
  const suggestions = pipe(
    contentLines(attachment.content),
    Arr.map((line) => suggestionOf(line)),
    Arr.getSomes,
  );
  return [hook, ...suggestions];
};

const eventsOf = (
  attachment: Attachment,
  target: (file: string) => Target,
): readonly TelemetryEvent[] => {
  if (attachment.type === "skill_listing") {
    const names = pipe(
      attachment.names,
      Arr.map((name) => textOf(name)),
      Arr.filter(Str.isNonEmpty),
    );
    return [{ kind: "skills_offered", names }];
  }
  if (attachment.type === "instructions") {
    const targets = pipe(
      attachment.files,
      Arr.map((file) => decodeFile(file)),
      Arr.getSomes,
      Arr.map((file) => file.path),
      Arr.filter(Str.isNonEmpty),
      Arr.map((file) => target(file)),
    );
    return [{ kind: "instructions", targets }];
  }
  if (Str.startsWith("hook_")(attachment.type)) {
    return hookEvents(attachment);
  }
  return [];
};

/** @hime5 mstyle.hooks.lib.transcript-events.reason-chars */
const REASON_CHARS = 100;
/** @hime5 mstyle.hooks.lib.transcript-events.denial */
const DENIAL = /^(?:Error: )?(?<event>[A-Za-z]+):(?<tool>\S+) hook error: (?<reason>[^\n]*)/u;

/** @hime5 mstyle.hooks.lib.transcript-events.denied-line */
const DeniedLine = Schema.Struct({
  toolUseResult: Schema.String,
  permissionDecision: Schema.Struct({
    decision: Schema.Literal("reject"),
    source: Schema.Literal("hook"),
  }),
}).pipe(Schema.fromJsonString);

const decodeDenied = Schema.decodeUnknownOption(DeniedLine);

const deniedOf = (line: string): Option.Option<TelemetryEvent> =>
  pipe(
    decodeDenied(line),
    Option.flatMap((entry) => Option.fromNullishOr(DENIAL.exec(entry.toolUseResult))),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.map((groups): TelemetryEvent => ({
      kind: "denied",
      hookEvent: textOf(groups["event"]),
      tool: textOf(groups["tool"]),
      reason: Str.takeLeft(textOf(groups["reason"]), REASON_CHARS),
    })),
  );

const lineEvents = (line: string, target: (file: string) => Target): readonly TelemetryEvent[] =>
  Option.match(decodeAttachment(line), {
    onSome: (entry) => eventsOf(entry.attachment, target),
    onNone: () => Option.toArray(deniedOf(line)),
  });

export const transcriptEvents = (
  lines: string,
  target: (file: string) => Target,
): readonly TelemetryEvent[] =>
  pipe(
    Str.split("\n")(lines),
    Arr.flatMap((line) => lineEvents(line, target)),
  );
