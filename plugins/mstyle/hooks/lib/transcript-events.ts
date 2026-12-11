import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

import { textOf } from "./telemetry.ts";
import type { Target, TelemetryEvent } from "./telemetry.ts";

/** @hime5 mstyle.hooks.lib.transcript-events.suggestion-open */
const SUGGESTION_OPEN = "（";
/** @hime5 mstyle.hooks.lib.transcript-events.suggestion-close */
const SUGGESTION_CLOSE = "）: ";

const isSourceChar = (ch: string): boolean =>
  (ch >= "a" && ch <= "z") || (ch >= "0" && ch <= "9") || ch === "-";

const isSourceId = (text: string): boolean =>
  Str.isNonEmpty(text) && pipe(text, Arr.fromIterable, Arr.every(isSourceChar));

/** @hime5 mstyle.hooks.lib.transcript-events.start-index */
const START_INDEX = 0;
/** @hime5 mstyle.hooks.lib.transcript-events.step */
const STEP = 1;

const parseSuggestionNames = (rawNames: string): readonly string[] =>
  pipe(
    rawNames,
    Str.replaceAll("、", ","),
    Str.split(","),
    Arr.map(Str.trim),
    Arr.filter(Str.isNonEmpty),
  );

const suggestionOf = (content: string): Option.Option<TelemetryEvent> => {
  const first = Option.getOrElse(Arr.head(Str.split("\n")(content)), () => "");
  return pipe(
    Str.indexOf(SUGGESTION_OPEN)(first),
    Option.flatMap((open) => {
      const source = Str.slice(START_INDEX, open)(first);
      const rest = Str.slice(open + SUGGESTION_OPEN.length)(first);
      return pipe(
        Str.indexOf(SUGGESTION_CLOSE)(rest),
        Option.filter(() => isSourceId(source)),
        Option.map((close) =>
          parseSuggestionNames(Str.slice(close + SUGGESTION_CLOSE.length)(rest)),
        ),
        Option.filter((names) => !Arr.isReadonlyArrayEmpty(names)),
        Option.map((names): TelemetryEvent => ({ kind: "suggested", source, names })),
      );
    }),
  );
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

const stripErrorPrefix = (line: string): string => {
  if (Str.startsWith(ERROR_PREFIX)(line)) {
    return Str.slice(ERROR_PREFIX.length)(line);
  }
  return line;
};

const parseDenialHead = (
  head: string,
): Option.Option<Readonly<{ hookEvent: string; tool: string }>> =>
  pipe(
    Str.indexOf(":")(head),
    Option.map((colon) => ({
      hookEvent: Str.slice(START_INDEX, colon)(head),
      tool: Str.slice(colon + STEP)(head),
    })),
    Option.filter(
      ({ hookEvent, tool }) =>
        isAsciiLetters(hookEvent) && Str.isNonEmpty(tool) && !Str.includes(" ")(tool),
    ),
  );

const parseDenial = (raw: string): Option.Option<TelemetryEvent> => {
  const firstLine = Option.getOrElse(Arr.head(Str.split("\n")(raw)), () => "");
  const body = stripErrorPrefix(firstLine);
  const marker = Str.indexOf(HOOK_ERROR_MARKER)(body);
  if (Option.isNone(marker)) {
    return Option.none();
  }
  const head = parseDenialHead(Str.slice(START_INDEX, marker.value)(body));
  if (Option.isNone(head)) {
    return Option.none();
  }
  const reason = Str.takeLeft(
    Str.slice(marker.value + HOOK_ERROR_MARKER.length)(body),
    REASON_CHARS,
  );
  return Option.some<TelemetryEvent>({
    kind: "denied",
    hookEvent: head.value.hookEvent,
    tool: head.value.tool,
    reason,
  });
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
