import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

import { textOf } from "./telemetry.ts";
import type { Target, TelemetryEvent } from "./telemetry.ts";

/** @hime5 mstyle.hooks.lib.transcript-events.suggestion-open */
const SUGGESTION_OPEN = "（";
/** @hime5 mstyle.hooks.lib.transcript-events.suggestion-close */
const SUGGESTION_CLOSE = "）: ";

const isSourceId = (text: string): boolean =>
  Str.isNonEmpty(text) &&
  Arr.every(
    Arr.fromIterable(text),
    (char) => (char >= "a" && char <= "z") || (char >= "0" && char <= "9") || char === "-",
  );

const suggestionOf = (content: string): Option.Option<TelemetryEvent> => {
  const first = Option.getOrElse(Arr.head(Str.split("\n")(content)), () => "");
  const open = Str.indexOf(SUGGESTION_OPEN)(first);
  if (Option.isNone(open)) {
    return Option.none();
  }
  const source = Str.slice(0, open.value)(first);
  if (!isSourceId(source)) {
    return Option.none();
  }
  const rest = Str.slice(open.value + SUGGESTION_OPEN.length)(first);
  const close = Str.indexOf(SUGGESTION_CLOSE)(rest);
  if (Option.isNone(close)) {
    return Option.none();
  }
  const rawNames = Str.slice(close.value + SUGGESTION_CLOSE.length)(rest);
  const names = pipe(
    rawNames,
    Str.replaceAll("、", ","),
    Str.split(","),
    Arr.map(Str.trim),
    Arr.filter(Str.isNonEmpty),
  );
  if (Arr.isReadonlyArrayEmpty(names)) {
    return Option.none();
  }
  return Option.some<TelemetryEvent>({ kind: "suggested", source, names });
};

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
/** @hime5 mstyle.hooks.lib.transcript-events.error-prefix */
const ERROR_PREFIX = "Error: ";
/** @hime5 mstyle.hooks.lib.transcript-events.hook-error-marker */
const HOOK_ERROR_MARKER = " hook error: ";

/** @hime5 mstyle.hooks.lib.transcript-events.denied-line */
const DeniedLine = Schema.Struct({
  toolUseResult: Schema.String,
  permissionDecision: Schema.Struct({
    decision: Schema.Literal("reject"),
    source: Schema.Literal("hook"),
  }),
}).pipe(Schema.fromJsonString);

const decodeDenied = Schema.decodeUnknownOption(DeniedLine);

const isAsciiLetters = (text: string): boolean =>
  Str.isNonEmpty(text) &&
  Arr.every(
    Arr.fromIterable(text),
    (char) => (char >= "A" && char <= "Z") || (char >= "a" && char <= "z"),
  );

const parseDenial = (raw: string): Option.Option<TelemetryEvent> => {
  const firstLine = Option.getOrElse(Arr.head(Str.split("\n")(raw)), () => "");
  const body = Str.startsWith(ERROR_PREFIX)(firstLine)
    ? Str.slice(ERROR_PREFIX.length)(firstLine)
    : firstLine;
  const marker = Str.indexOf(HOOK_ERROR_MARKER)(body);
  if (Option.isNone(marker)) {
    return Option.none();
  }
  const head = Str.slice(0, marker.value)(body);
  const colon = Str.indexOf(":")(head);
  if (Option.isNone(colon)) {
    return Option.none();
  }
  const hookEvent = Str.slice(0, colon.value)(head);
  const tool = Str.slice(colon.value + 1)(head);
  if (!isAsciiLetters(hookEvent) || Str.isEmpty(tool) || Str.includes(" ")(tool)) {
    return Option.none();
  }
  const reason = Str.takeLeft(
    Str.slice(marker.value + HOOK_ERROR_MARKER.length)(body),
    REASON_CHARS,
  );
  return Option.some<TelemetryEvent>({ kind: "denied", hookEvent, tool, reason });
};

const deniedOf = (line: string): Option.Option<TelemetryEvent> =>
  pipe(
    decodeDenied(line),
    Option.flatMap((entry) => parseDenial(entry.toolUseResult)),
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
