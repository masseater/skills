import { describe, expect, it } from "@effect/vitest";

import { readCompletion, uniquePairs } from "./report.ts";
import type { Pair } from "./report.ts";

/** @hime5 cross-similar-code.similar-code-report-test.limit */
const LIMIT = 10_000;
/** @hime5 cross-similar-code.similar-code-report-test.extracted */
const EXTRACTED = 2399;
/** @hime5 cross-similar-code.similar-code-report-test.embedded */
const EMBEDDED = 5636;
/** @hime5 cross-similar-code.similar-code-report-test.side-lines */
const SIDE_LINES = 3;
/** @hime5 cross-similar-code.similar-code-report-test.line */
const LINE = 1;
/** @hime5 cross-similar-code.similar-code-report-test.similarity */
const SIMILARITY = 0.9;
/** @hime5 cross-similar-code.similar-code-report-test.distinct */
const DISTINCT = 2;

const side = (path: string): Pair["left"] => ({
  path,
  name: "f",
  startLine: LINE,
  endLine: LINE + SIDE_LINES,
});

const pair = (left: string, right: string): Pair => ({
  similarity: SIMILARITY,
  left: side(left),
  right: side(right),
});

const reportOf = (extracted: number, embedding: string, comparison: string): unknown => ({
  completion: {
    limits: { max_functions: LIMIT },
    phases: [
      { phase: "extraction", status: "partial", processed: extracted },
      { phase: "embedding", status: embedding },
      { phase: "comparison", status: comparison },
    ],
  },
});

const truncatedBy = (reason: string): unknown => ({
  completion: {
    limits: { max_functions: LIMIT },
    phases: [
      { phase: "embedding", status: "partial", processed: EMBEDDED, total: EMBEDDED },
      { phase: "comparison", status: "complete" },
    ],
    skips: [{ phase: "embedding", reason, count: SIDE_LINES }],
  },
});

describe("readCompletion", () => {
  it("does not treat unsupported function forms in extraction as a failure", () => {
    expect(readCompletion(reportOf(EXTRACTED, "complete", "complete"))).toStrictEqual({
      capped: false,
      embedded: true,
      compared: true,
      reasons: [],
      extracted: EXTRACTED,
      limit: LIMIT,
    });
  });

  it("flags a root that reached the function limit, and unfinished phases", () => {
    const done = readCompletion(reportOf(LIMIT, "partial", "complete"));

    expect(done.capped).toBe(true);
    expect(done.reasons).toStrictEqual(["embedding partial"]);
  });

  it("counts an embedding that only truncated over-long functions as complete", () => {
    expect(readCompletion(truncatedBy("token-truncation"))).toMatchObject({
      embedded: true,
      reasons: [],
    });
    expect(readCompletion(truncatedBy("provider-error"))).toMatchObject({
      embedded: false,
      reasons: ["embedding partial"],
    });
  });

  it("reports a missing report as unfinished", () => {
    expect(readCompletion("").embedded).toBe(false);
  });
});

describe("uniquePairs", () => {
  it("keeps each pair once, whichever side it is seen from, within one repository or across two", () => {
    const pairs = [
      pair("a/x.ts", "b/y.ts"),
      pair("b/y.ts", "a/x.ts"),
      pair("a/x.ts", "a/z.ts"),
      pair("a/z.ts", "a/x.ts"),
    ];

    expect(uniquePairs(pairs)).toHaveLength(DISTINCT);
  });
});
