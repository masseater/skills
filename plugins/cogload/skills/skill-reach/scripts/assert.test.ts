import { describe, expect, it } from "@effect/vitest";

import { grades, scoreFrom, traceFrom } from "./assert.ts";
import type { AssertionContext } from "./assert.ts";
import type { Score } from "./live-score.ts";

/** @hime5 cogload.skill-reach.assert.test.half */
const HALF = 0.5;
/** @hime5 cogload.skill-reach.assert.test.one */
const ONE = 1;
/** @hime5 cogload.skill-reach.assert.test.no-titles */
const NO_TITLES = new Map<string, string>();
/** @hime5 cogload.skill-reach.assert.test.fix-bug */
const FIX_BUG = String.raw`usecases/fix-bug\.md`;
/** @hime5 cogload.skill-reach.assert.test.measure */
const MEASURE = String.raw`usecases/measure\.md`;

/** @hime5 cogload.skill-reach.assert.test.transcript */
const TRANSCRIPT: readonly unknown[] = [
  {
    type: "attachment",
    attachment: {
      type: "hook_additional_context",
      hookEvent: "UserPromptSubmit",
      hookName: "UserPromptSubmit",
      content: ["cogload（関係しそうな手順と資料。合えば Read で開く）: /s/usecases/fix-bug.md"],
    },
  },
  {
    type: "assistant",
    message: {
      content: [
        { type: "text", text: "fix-bug を読む" },
        {
          type: "tool_use",
          id: "t1",
          name: "Read",
          input: { file_path: "/s/usecases/fix-bug.md" },
        },
        { type: "tool_use", id: "t2", name: "Edit", input: { file_path: "/a.ts" } },
      ],
    },
  },
];

const contextOf = (patterns: readonly string[]): AssertionContext => ({
  vars: { id: "case", prompt: "直して", expect: patterns },
  providerResponse: {
    sessionId: "s1",
    output: "照らし合わせる差分はない",
    metadata: { numTurns: 2, permissionDenials: [{ tool_use_id: "t2" }] },
  },
});

const scoreOf = (patterns: readonly string[], transcript: readonly unknown[]): Score => {
  const context = contextOf(patterns);
  return scoreFrom(context, traceFrom(context, transcript), NO_TITLES);
};

describe("expectation grades", () => {
  it("passes a playbook that was suggested, read before the change and named", () => {
    const found = scoreOf([FIX_BUG], TRANSCRIPT);

    expect(grades.suggested(found)).toMatchObject({ pass: true, score: 1 });
    expect(grades.read(found)).toMatchObject({ pass: true });
    expect(grades.beforeAction(found)).toMatchObject({ pass: true });
    expect(grades.named(found)).toMatchObject({ pass: true });
    expect(found.denied).toBe(ONE);
  });

  it("gives the share of the expected playbooks that were read", () => {
    const found = scoreOf([FIX_BUG, MEASURE], TRANSCRIPT);

    expect(grades.read(found)).toMatchObject({ pass: false, score: HALF });
  });
});

describe("control grades", () => {
  it("fails a control case that was shown or read a playbook", () => {
    const found = scoreOf([], TRANSCRIPT);

    expect(grades.controlSuggested(found)).toMatchObject({ pass: false, score: 0 });
    expect(grades.controlDocs(found)).toMatchObject({ pass: false, score: 0 });
  });

  it("passes a quiet control case", () => {
    const found = scoreOf([], []);

    expect(grades.controlSuggested(found)).toMatchObject({ pass: true, score: 1 });
    expect(grades.controlDocs(found)).toMatchObject({ pass: true, score: 1 });
  });
});
