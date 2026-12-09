import { Array as Arr, Option, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { applyChecklist, applyResolved, isResolved, parseChecklist } from "./task-graph.ts";
import type { Graph, GraphTask } from "./task-graph.ts";

/** @hime5 mstyle.hooks.lib.task-graph.test.at */
const AT = "2026-11-28T13:00:00Z";
/** @hime5 mstyle.hooks.lib.task-graph.test.thread */
const THREAD = "cmsg_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbc12Xy";

const graph = (tasks: readonly GraphTask[]): Graph => ({
  generatedAt: "2026-11-28T11:00:00Z",
  goals: [
    { id: "g-msch", title: "msch" },
    { id: "g-ops", title: "運用" },
  ],
  tasks,
});

const task = (overrides: Partial<GraphTask>): GraphTask => ({
  id: "t-one",
  goal: "g-ops",
  title: "一つ目",
  status: "run",
  deps: [],
  updatedAt: "2026-11-28T10:00:00Z",
  now: "前の作業",
  threads: [{ id: THREAD, title: "一つ目" }],
  prs: [],
  ...overrides,
});

const firstTask = (value: Graph): GraphTask => Option.getOrThrow(Arr.head(value.tasks));

const resolvedTask = (value: Graph, result: string): GraphTask =>
  pipe(applyResolved(value, { threadId: THREAD, result, at: AT }), Option.getOrThrow, firstTask);

/** @hime5 mstyle.hooks.lib.task-graph.test.checklist */
const checklist = { title: "新しい作業", now: Option.some("調べる") };

describe("parseChecklist", () => {
  it("takes the header as the title and the first in-progress step as now", () => {
    expect(parseChecklist("見出し\n\n✓ 済んだ\n✱ 今やる\n○ 次")).toStrictEqual(
      Option.some({ title: "見出し", now: Option.some("今やる") }),
    );
  });

  it("falls back to the first step not started", () => {
    expect(parseChecklist("見出し\n✓ 済んだ\n○ 次")).toStrictEqual(
      Option.some({ title: "見出し", now: Option.some("次") }),
    );
  });

  it("has no now when every step is done", () => {
    expect(parseChecklist("見出し\n✓ 済んだ")).toStrictEqual(
      Option.some({ title: "見出し", now: Option.none() }),
    );
  });
});

describe("applyChecklist", () => {
  it("creates a run task for a thread no task holds", () => {
    const next = applyChecklist(graph([]), { threadId: THREAD, checklist, at: AT });

    expect(next.generatedAt).toBe(AT);
    expect(next.tasks).toStrictEqual([
      {
        id: "t-bc12xy",
        goal: "g-ops",
        title: "新しい作業",
        status: "run",
        deps: [],
        updatedAt: AT,
        now: "調べる",
        threads: [{ id: THREAD, title: "新しい作業" }],
        prs: [],
      },
    ]);
  });

  it("refreshes now of a run task that has one thread", () => {
    const next = applyChecklist(graph([task({})]), { threadId: THREAD, checklist, at: AT });

    expect(firstTask(next)).toMatchObject({ now: "調べる", updatedAt: AT, status: "run" });
  });

  it("keeps updatedAt when nothing changed", () => {
    const next = applyChecklist(graph([task({ now: "調べる" })]), {
      threadId: THREAD,
      checklist,
      at: AT,
    });

    expect(firstTask(next).updatedAt).toBe("2026-11-28T10:00:00Z");
  });

  it("keeps now of a task shared by several threads", () => {
    const shared = task({
      threads: [
        { id: THREAD, title: "a" },
        { id: "cmsg_other", title: "b" },
      ],
    });
    const next = applyChecklist(graph([shared]), { threadId: THREAD, checklist, at: AT });

    expect(firstTask(next).now).toBe("前の作業");
  });
});

describe("applyChecklist on a task in another state", () => {
  it("reopens a done task and clears its result and the resolved mark", () => {
    const done = task({
      status: "done",
      result: "終わった",
      threads: [{ id: THREAD, title: "a", resolvedAt: "2026-11-28T12:00:00Z" }],
    });
    const next = applyChecklist(graph([done]), { threadId: THREAD, checklist, at: AT });

    expect(firstTask(next)).toMatchObject({
      status: "run",
      now: "調べる",
      threads: [{ id: THREAD, title: "a" }],
    });
    expect(firstTask(next)).not.toHaveProperty("result");
  });

  it("leaves a waiting-on-the-owner task as it is", () => {
    const asking = task({ status: "you", ask: "答える" });
    const next = applyChecklist(graph([asking]), { threadId: THREAD, checklist, at: AT });

    expect(firstTask(next)).toMatchObject({ status: "you", ask: "答える", now: "前の作業" });
  });

  it("leaves a recurring task as it is", () => {
    const next = applyChecklist(graph([task({ status: "sched" })]), {
      threadId: THREAD,
      checklist,
      at: AT,
    });

    expect(firstTask(next)).toMatchObject({ status: "sched", now: "前の作業" });
  });

  it("falls back to the first goal when the default one is missing", () => {
    const next = applyChecklist(
      { ...graph([]), goals: [{ id: "g-msch", title: "msch" }] },
      { threadId: THREAD, checklist, at: AT },
    );

    expect(firstTask(next).goal).toBe("g-msch");
  });
});

describe("applyResolved", () => {
  it("closes a task whose threads are all resolved", () => {
    const next = resolvedTask(graph([task({ ask: "x" })]), "できた");

    expect(next).toMatchObject({
      status: "done",
      result: "できた",
      updatedAt: AT,
      threads: [{ id: THREAD, resolvedAt: AT }],
    });
    expect(next).not.toHaveProperty("now");
    expect(next).not.toHaveProperty("ask");
  });

  it("keeps a task open while another thread of it is unresolved", () => {
    const shared = task({
      threads: [
        { id: THREAD, title: "a" },
        { id: "cmsg_other", title: "b" },
      ],
    });
    const next = resolvedTask(graph([shared]), "できた");

    expect(next).toMatchObject({ status: "run", now: "前の作業" });
    expect(Arr.head(next.threads)).toMatchObject(Option.some({ resolvedAt: AT }));
  });
});

describe("applyResolved on a resolved or missing thread", () => {
  it("closes the task when the last open thread resolves", () => {
    const shared = task({
      threads: [
        { id: THREAD, title: "a" },
        { id: "cmsg_other", title: "b", resolvedAt: "2026-11-28T09:00:00Z" },
      ],
    });

    expect(resolvedTask(graph([shared]), "できた").status).toBe("done");
  });

  it("does nothing when the thread is already marked resolved", () => {
    const start = graph([task({})]);
    const first = Option.getOrThrow(
      applyResolved(start, { threadId: THREAD, result: "できた", at: AT }),
    );
    const again = applyResolved(first, {
      threadId: THREAD,
      result: "もう一度",
      at: "2026-11-28T14:00:00Z",
    });

    expect(isResolved(first, THREAD)).toBe(true);
    expect(again).toStrictEqual(Option.none());
  });

  it("does nothing for a thread no task holds or a recurring task", () => {
    const update = { threadId: THREAD, result: "x", at: AT };

    expect(applyResolved(graph([]), update)).toStrictEqual(Option.none());

    const recurring = graph([task({ status: "sched" })]);

    expect(applyResolved(recurring, update)).toStrictEqual(Option.none());
  });
});
