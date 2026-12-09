import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { lastReportLine, threadIdFromTranscript } from "./thread-transcript.ts";

/** @hime5 mstyle.hooks.lib.thread-transcript.test.thread */
const THREAD = "cmsg_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbc12Xy";
/** @hime5 mstyle.hooks.lib.thread-transcript.test.empty-entry */
const EMPTY_ENTRY = '{"message":{"content":[]}}';

const entry = (text: string): string =>
  `{"message":{"content":[{"type":"tool_use","name":"mcp__hearthbot__post_message","input":{"text":"${text}"}}]}}`;

describe("threadIdFromTranscript", () => {
  it("reads it from the wake at the top of a transcript, escaped or not", () => {
    expect(threadIdFromTranscript(`{"content":"<thread ts=\\"${THREAD}\\">"}`)).toStrictEqual(
      Option.some(THREAD),
    );
    expect(threadIdFromTranscript(`<thread ts="${THREAD}">`)).toStrictEqual(Option.some(THREAD));
  });
});

describe("lastReportLine", () => {
  it("takes the first line of the last report", () => {
    const transcript = [entry("古い報告"), EMPTY_ENTRY, entry(String.raw`\n結果の一行\n詳細`)].join(
      "\n",
    );

    expect(lastReportLine(transcript)).toStrictEqual(Option.some("結果の一行"));
  });

  it("has nothing when no report was posted", () => {
    expect(lastReportLine(EMPTY_ENTRY)).toStrictEqual(Option.none());
  });
});
