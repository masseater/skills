import { describe, expect, it } from "@effect/vitest";
import { Option } from "effect";

import { batchKindsOf, otelEventsOf } from "./live-otel.ts";
import { score, tally } from "./live-score.ts";
import type { LiveCase, Step, Trace } from "./live-score.ts";
import { bodyOf } from "./live-sink.ts";
import { mutates, readsOf, traceOf, transcriptToolsOf } from "./live-trace.ts";

const SECOND = 1;
const COST = 0.25;
const NONE = 0;
const ONE = 1;
const TWO = 2;

const step = (tool: string, target: string): Step => ({
  tool,
  target,
  mutates: false,
  denied: false,
  reads: [target],
});

const edit = (target: string): Step => ({
  tool: "Edit",
  target,
  mutates: true,
  denied: true,
  reads: [],
});

const traceWith = (steps: readonly Step[], reply: string, hookText: string): Trace => ({
  id: "case",
  error: "",
  session: "s1",
  steps,
  hooks: [
    { event: "UserPromptSubmit", name: "UserPromptSubmit", outcome: "success", text: hookText },
  ],
  reply,
  usage: {
    turns: TWO,
    costUsd: COST,
    durationMs: NONE,
    inputTokens: NONE,
    outputTokens: NONE,
    cacheReadTokens: NONE,
  },
});

const bugCase: LiveCase = {
  id: "case",
  prompt: "直して",
  expect: [String.raw`usecases/fix-bug\.md`],
};
const control: LiveCase = { id: "control", prompt: "17 × 23", expect: [] };
const noObservation = { otel: [], batchKinds: [] };

describe("score", () => {
  it("counts a playbook read before the first change and named in the reply", () => {
    const trace = traceWith(
      [step("Skill", "mstyle"), step("Read", "/s/usecases/fix-bug.md"), edit("/a.ts")],
      "fix-bug に沿って直した",
      "- /s/usecases/fix-bug.md: バグを直すときに読む",
    );
    const [expectation] = score(bugCase, trace, noObservation).expectations;

    expect(expectation).toStrictEqual({
      pattern: String.raw`usecases/fix-bug\.md`,
      suggested: true,
      readAt: Option.some(SECOND),
      beforeAction: true,
      named: true,
    });
  });

  it("does not count a playbook read after the first change", () => {
    const trace = traceWith([edit("/a.ts"), step("Read", "/s/usecases/fix-bug.md")], "直した", "");
    const result = score(bugCase, trace, noObservation);

    expect(result.expectations).toMatchObject([{ beforeAction: false, suggested: false }]);
    expect(result.denied).toBe(ONE);
  });
});

describe("score of a control case", () => {
  it("lists the playbooks a control case read", () => {
    const trace = traceWith([step("Read", "/s/usecases/fix-bug.md")], "391", "");
    const result = score(control, trace, noObservation);

    expect(result.control).toBe(true);
    expect(result.docsRead).toStrictEqual(["/s/usecases/fix-bug.md"]);
    expect(tally([result]).controlsWithDocs).toBe(ONE);
  });

  it("counts a control case that a hook suggested something for", () => {
    const quiet = score(control, traceWith([], "391", "mstyle スキルを読むこと。"), noObservation);
    const noisy = score(
      control,
      traceWith([], "391", "cogload（関係しそうなスキル）: writing, db\n- writing: 文章"),
      noObservation,
    );

    expect(noisy.suggestions).toStrictEqual(["writing", "db"]);
    expect(tally([quiet, noisy]).controlsSuggested).toBe(ONE);
  });

  it("counts the session's own OpenTelemetry events and telemetry batches", () => {
    const trace = traceWith([], "", "");
    const result = score(control, trace, {
      otel: [
        { session: "s1", event: "tool_result", tool: "Read" },
        { session: "s2", event: "tool_result", tool: "Read" },
      ],
      batchKinds: ["skill", "skill"],
    });

    expect(result.otelEvents).toStrictEqual({ tool_result: ONE });
    expect(result.otelTools).toBe(ONE);
    expect(result.batchKinds).toStrictEqual({ skill: TWO });
  });
});

const attribute = (
  key: string,
  value: string,
): { readonly key: string; readonly value: { readonly stringValue: string } } => ({
  key,
  value: { stringValue: value },
});

describe("otelEventsOf", () => {
  it("reads the session, event and tool of each log record", () => {
    const events = otelEventsOf([
      {
        path: "/v1/logs",
        body: {
          resourceLogs: [
            {
              scopeLogs: [
                {
                  logRecords: [
                    {
                      attributes: [
                        attribute("session.id", "s1"),
                        attribute("event.name", "tool_result"),
                        attribute("tool_name", "Skill"),
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
      { path: "/v1/metrics", body: {} },
    ]);

    expect(events).toStrictEqual([{ session: "s1", event: "tool_result", tool: "Skill" }]);
  });
});

describe("batchKindsOf", () => {
  it("reads the kinds of the session's batches only", () => {
    const kinds = batchKindsOf(
      [
        { path: "/v1/batches/s1/0", body: { events: [{ kind: "skill" }, { kind: "tool" }] } },
        { path: "/v1/batches/s2/0", body: [{ kind: "skill" }] },
      ],
      "s1",
    );

    expect(kinds).toStrictEqual(["skill", "tool"]);
  });
});

describe("bodyOf", () => {
  it("parses JSON, JSON lines and leaves other text as it is", () => {
    expect(bodyOf('{"at":1}')).toStrictEqual({ at: ONE });
    expect(bodyOf('{"at":1}\n{"at":2}\n')).toStrictEqual([{ at: ONE }, { at: TWO }]);
    expect(bodyOf("plain")).toBe("plain");
  });
});

describe("mutates", () => {
  it("treats edits and non-read-only commands as changes", () => {
    expect(mutates("Edit", {})).toBe(true);
    expect(mutates("Bash", { command: "git log --oneline" })).toBe(false);
    expect(mutates("Bash", { command: "git push" })).toBe(true);
    expect(mutates("Bash", { command: "cat a > b" })).toBe(true);
    expect(mutates("Read", { file_path: "/a" })).toBe(false);
    expect(mutates("Bash", { command: "D=/s; cat $D/a.md; ls $D 2>/dev/null | head" })).toBe(false);
  });
});

describe("readsOf", () => {
  it("reads the Markdown paths of a read-only command", () => {
    expect(
      readsOf("Bash", { command: "D=/s; cat $D/usecases/fix-bug.md; tail -3 now.md" }),
    ).toStrictEqual(["$D/usecases/fix-bug.md", "now.md"]);
    expect(readsOf("Bash", { command: "cat a.md > b.md" })).toStrictEqual([]);
  });

  it("reads the transcript's own message shape", () => {
    expect(
      transcriptToolsOf([
        { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "Read", input: {} }] },
      ]),
    ).toBe(ONE);
  });
});

const STREAM: readonly unknown[] = [
  {
    type: "system",
    subtype: "hook_response",
    hook_event: "UserPromptSubmit",
    hook_name: "UserPromptSubmit",
    outcome: "success",
    output: "",
    stdout: "cogload: mstyle",
  },
  {
    type: "assistant",
    message: {
      content: [
        { type: "text", text: "読む" },
        { type: "tool_use", id: "t1", name: "Skill", input: { skill: "mstyle" } },
        { type: "tool_use", id: "t2", name: "Write", input: { file_path: "/a" } },
      ],
    },
  },
  {
    type: "result",
    session_id: "s1",
    num_turns: TWO,
    total_cost_usd: COST,
    duration_ms: ONE,
    result: "終えた",
    usage: { input_tokens: ONE, output_tokens: TWO },
    permission_denials: [{ tool_use_id: "t2" }],
  },
];

describe("traceOf", () => {
  it("collects tool uses, hook outputs, denials and usage from the stream", () => {
    const trace = traceOf("case", STREAM);

    expect(trace.session).toBe("s1");
    expect(trace.steps).toStrictEqual([
      { tool: "Skill", target: "mstyle", mutates: false, denied: false, reads: ["mstyle"] },
      { tool: "Write", target: "/a", mutates: true, denied: true, reads: [] },
    ]);
    expect(trace.hooks).toMatchObject([{ event: "UserPromptSubmit" }]);
    expect(trace.usage.costUsd).toBe(COST);
  });
});
