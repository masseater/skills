import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 mstyle.hooks.lib.thread-transcript.report-tool */
export const REPORT_TOOL = "mcp__hearthbot__post_message";

/** @hime5 mstyle.hooks.lib.thread-transcript.wake-prefix */
const WAKE_PREFIX = "thread ts=";
/** @hime5 mstyle.hooks.lib.thread-transcript.id-prefix */
const ID_PREFIX = "cmsg_";
/** @hime5 mstyle.hooks.lib.thread-transcript.report-line-limit */
const REPORT_LINE_LIMIT = 160;

const isAlphaNum = (char: string): boolean =>
  (char >= "A" && char <= "Z") || (char >= "a" && char <= "z") || (char >= "0" && char <= "9");

/** @hime5 mstyle.hooks.lib.thread-transcript.step */
const STEP = 1;
/** @hime5 mstyle.hooks.lib.thread-transcript.start-index */
const START_INDEX = 0;

const stripLeading =
  (prefix: string) =>
  (value: string): string => {
    if (Str.startsWith(prefix)(value)) {
      return Str.slice(prefix.length)(value);
    }
    return value;
  };

const idEnd = (quoted: string): number => {
  let end = ID_PREFIX.length;
  while (end < quoted.length && isAlphaNum(quoted[end] ?? "")) {
    end += STEP;
  }
  return end;
};

const extractThreadId = (afterPrefix: string): Option.Option<string> => {
  const unescaped = stripLeading("\\")(afterPrefix);
  if (!Str.startsWith('"')(unescaped)) {
    return Option.none();
  }
  const quoted = Str.slice(STEP)(unescaped);
  if (!Str.startsWith(ID_PREFIX)(quoted)) {
    return Option.none();
  }
  const end = idEnd(quoted);
  return Option.liftPredicate(Str.slice(START_INDEX, end)(quoted), () => end > ID_PREFIX.length);
};

export const threadIdFromTranscript = (head: string): Option.Option<string> =>
  pipe(Str.split(WAKE_PREFIX)(head), Arr.drop(STEP), Arr.findFirst(extractThreadId));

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
