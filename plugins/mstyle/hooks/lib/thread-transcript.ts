import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 mstyle.hooks.lib.thread-transcript.report-tool */
export const REPORT_TOOL = "mcp__hearthbot__post_message";

/** @hime5 mstyle.hooks.lib.thread-transcript.wake-thread */
const WAKE_THREAD = /thread ts=\\?"(?<id>cmsg_[A-Za-z0-9]+)/u;
/** @hime5 mstyle.hooks.lib.thread-transcript.report-line-limit */
const REPORT_LINE_LIMIT = 160;

export const threadIdFromTranscript = (head: string): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(WAKE_THREAD.exec(head)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups["id"])),
  );

/** @hime5 mstyle.hooks.lib.thread-transcript.report-input */
const ReportInput = Schema.Struct({ text: Schema.String });

/** @hime5 mstyle.hooks.lib.thread-transcript.report-call */
const ReportCall = Schema.Struct({
  type: Schema.Literal("tool_use"),
  name: Schema.Literal(REPORT_TOOL),
  input: ReportInput,
});

/** @hime5 mstyle.hooks.lib.thread-transcript.entry-message */
const EntryMessage = Schema.Struct({ content: Schema.Array(Schema.Unknown) });
/** @hime5 mstyle.hooks.lib.thread-transcript.transcript-entry */
const TranscriptEntry = Schema.Struct({ message: EntryMessage });

const decodeReport = Schema.decodeUnknownOption(ReportCall);
const decodeEntry = Schema.decodeUnknownOption(Schema.fromJsonString(TranscriptEntry));

const reportText = (raw: string): Option.Option<string> =>
  pipe(
    decodeEntry(raw),
    Option.flatMap((entry) =>
      pipe(
        Arr.reverse(entry.message.content),
        Arr.map((item) => decodeReport(item)),
        Arr.getSomes,
        Arr.head,
      ),
    ),
    Option.map((call) => call.input.text),
  );

const firstLine = (text: string): Option.Option<string> =>
  pipe(
    Str.split("\n")(text),
    Arr.map(Str.trim),
    Arr.findFirst(Str.isNonEmpty),
    Option.map((line) => Str.takeLeft(line, REPORT_LINE_LIMIT)),
  );

export const lastReportLine = (transcript: string): Option.Option<string> =>
  pipe(
    Str.split("\n")(transcript),
    Arr.reverse,
    Arr.filter(Str.includes(REPORT_TOOL)),
    Arr.findFirst((raw) => pipe(reportText(raw), Option.flatMap(firstLine))),
  );
