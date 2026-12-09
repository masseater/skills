import { Array as Arr, Option, Predicate, Schema, String as Str, pipe } from "effect";

/** @hime5 mstyle.hooks.lib.task-graph.graph-path */
export const GRAPH_PATH = "/mnt/project-files/status-view/graph.json";
/** @hime5 mstyle.hooks.lib.task-graph.default-goal */
export const DEFAULT_GOAL = "g-ops";
/** @hime5 mstyle.hooks.lib.task-graph.checklist-tool */
export const CHECKLIST_TOOL = "mcp__hearthbot__update_progress_checklist";
/** @hime5 mstyle.hooks.lib.task-graph.resolve-tool */
export const RESOLVE_TOOL = "mcp__hearthbot__set_thread_resolved";

/** @hime5 mstyle.hooks.lib.task-graph.id-tail */
const ID_TAIL = 6;
/** @hime5 mstyle.hooks.lib.task-graph.mark-length */
const MARK_LENGTH = 1;
/** @hime5 mstyle.hooks.lib.task-graph.in-progress */
const IN_PROGRESS = "✱";
/** @hime5 mstyle.hooks.lib.task-graph.not-started */
const NOT_STARTED = "○";
/** @hime5 mstyle.hooks.lib.task-graph.reopened */
const REOPENED = new Set(["done", "todo", "stall"]);
/** @hime5 mstyle.hooks.lib.task-graph.one */
const ONE = 1;

/** @hime5 mstyle.hooks.lib.task-graph.rest */
const Rest = [Schema.Record(Schema.String, Schema.Unknown)] as const;

/** @hime5 mstyle.hooks.lib.task-graph.graph-thread-schema */
const GraphThreadSchema = Schema.StructWithRest(
  Schema.Struct({
    id: Schema.String,
    title: Schema.String,
    resolvedAt: Schema.optionalKey(Schema.String),
  }),
  Rest,
);

/** @hime5 mstyle.hooks.lib.task-graph.graph-task-schema */
const GraphTaskSchema = Schema.StructWithRest(
  Schema.Struct({
    id: Schema.String,
    goal: Schema.String,
    title: Schema.String,
    status: Schema.String,
    deps: Schema.Array(Schema.String),
    updatedAt: Schema.String,
    now: Schema.optionalKey(Schema.String),
    ask: Schema.optionalKey(Schema.String),
    since: Schema.optionalKey(Schema.String),
    result: Schema.optionalKey(Schema.String),
    threads: Schema.Array(GraphThreadSchema),
    prs: Schema.Array(Schema.Unknown),
  }),
  Rest,
);

/** @hime5 mstyle.hooks.lib.task-graph.goal-schema */
const GoalSchema = Schema.Struct({ id: Schema.String, title: Schema.String });

/** @hime5 mstyle.hooks.lib.task-graph.graph-schema */
export const GraphSchema = Schema.StructWithRest(
  Schema.Struct({
    generatedAt: Schema.String,
    goals: Schema.Array(GoalSchema),
    tasks: Schema.Array(GraphTaskSchema),
  }),
  Rest,
);

export type GraphThread = typeof GraphThreadSchema.Type;
export type GraphTask = typeof GraphTaskSchema.Type;
export type Graph = typeof GraphSchema.Type;

/** @hime5 mstyle.hooks.lib.task-graph.checklist */
export interface Checklist {
  readonly title: string;
  readonly now: Option.Option<string>;
}

/** @hime5 mstyle.hooks.lib.task-graph.step */
interface Step {
  readonly mark: string;
  readonly text: string;
}

const stepOf = (line: string): Step => ({
  mark: Str.takeLeft(line, MARK_LENGTH),
  text: Str.trim(Str.slice(MARK_LENGTH)(line)),
});

const stepMarked = (steps: readonly Step[], mark: string): Option.Option<string> =>
  pipe(
    steps,
    Arr.findFirst((step) => step.mark === mark),
    Option.map((step) => step.text),
  );

export const parseChecklist = (text: string): Option.Option<Checklist> => {
  const lines = pipe(Str.split("\n")(text), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty));
  return Option.map(Arr.head(lines), (title) => {
    const steps = pipe(Arr.drop(lines, ONE), Arr.map(stepOf));
    const now = Option.orElse(stepMarked(steps, IN_PROGRESS), () => stepMarked(steps, NOT_STARTED));
    return { title, now };
  });
};

const holds =
  (threadId: string) =>
  (task: GraphTask): boolean =>
    pipe(
      task.threads,
      Arr.some((thread) => thread.id === threadId),
    );

const taskOf = (graph: Graph, threadId: string): Option.Option<GraphTask> =>
  pipe(graph.tasks, Arr.findFirst(holds(threadId)));

const newTaskId = (graph: Graph, threadId: string): string => {
  const base = `t-${Str.toLowerCase(Str.takeRight(threadId, ID_TAIL))}`;
  const taken = pipe(
    graph.tasks,
    Arr.some((task) => task.id === base),
  );
  if (taken) {
    return `${base}-${graph.tasks.length}`;
  }
  return base;
};

const defaultGoal = (graph: Graph): string => {
  const known = pipe(
    graph.goals,
    Arr.some((goal) => goal.id === DEFAULT_GOAL),
  );
  if (known) {
    return DEFAULT_GOAL;
  }
  return pipe(
    Arr.head(graph.goals),
    Option.map((goal) => goal.id),
    Option.getOrElse(() => DEFAULT_GOAL),
  );
};

const withTask = (graph: Graph, taskId: string, change: (task: GraphTask) => GraphTask): Graph => ({
  ...graph,
  tasks: pipe(
    graph.tasks,
    Arr.map((task) => {
      if (task.id === taskId) {
        return change(task);
      }
      return task;
    }),
  ),
});

const nowField = (now: Option.Option<string>): { readonly now?: string } =>
  Option.match(now, { onNone: () => ({}), onSome: (value) => ({ now: value }) });

/** @hime5 mstyle.hooks.lib.task-graph.checklist-update */
export interface ChecklistUpdate {
  readonly threadId: string;
  readonly checklist: Checklist;
  readonly at: string;
}

const created = (graph: Graph, update: ChecklistUpdate): GraphTask => ({
  id: newTaskId(graph, update.threadId),
  goal: defaultGoal(graph),
  title: update.checklist.title,
  status: "run",
  deps: [],
  updatedAt: update.at,
  ...nowField(update.checklist.now),
  threads: [{ id: update.threadId, title: update.checklist.title }],
  prs: [],
});

const reopenedThreads = (task: GraphTask, threadId: string): readonly GraphThread[] =>
  pipe(
    task.threads,
    Arr.map((thread) => {
      if (thread.id === threadId) {
        const { resolvedAt: _resolvedAt, ...open } = thread;
        return open;
      }
      return thread;
    }),
  );

/** @hime5 mstyle.hooks.lib.task-graph.refresh */
interface Refresh {
  readonly base: GraphTask;
  readonly status: string;
  readonly reopened: boolean;
}

const reopenedBase = (current: GraphTask): GraphTask => {
  const { result: _result, ask: _ask, since: _since, ...base } = current;
  return base;
};

const withoutNow = (current: GraphTask): GraphTask => {
  const { now: _now, ...rest } = current;
  return rest;
};

const refreshOf = (current: GraphTask): Refresh => {
  if (REOPENED.has(current.status)) {
    return {
      base: reopenedBase(current),
      status: "run",
      reopened: true,
    };
  }
  return { base: current, status: current.status, reopened: false };
};

const stamped = (changed: boolean, at: string, previous: string): string => {
  if (changed) {
    return at;
  }
  return previous;
};

const refreshed = (current: GraphTask, update: ChecklistUpdate): GraphTask => {
  const threads = reopenedThreads(current, update.threadId);
  const { base, status, reopened } = refreshOf(current);
  const single = pipe(
    update.checklist.now,
    Option.filter(() => threads.length === ONE && status === "run"),
  );
  const now = Option.orElse(single, () => Option.fromUndefinedOr(current.now));
  const changed = reopened || Option.exists(single, (value) => value !== current.now);
  return {
    ...withoutNow(base),
    threads,
    status,
    ...nowField(now),
    updatedAt: stamped(changed, update.at, current.updatedAt),
  };
};

export const applyChecklist = (graph: Graph, update: ChecklistUpdate): Graph => {
  const dated = { ...graph, generatedAt: update.at };
  return Option.match(taskOf(graph, update.threadId), {
    onNone: () => ({ ...dated, tasks: [...graph.tasks, created(graph, update)] }),
    onSome: (task) => {
      if (task.status === "sched") {
        return dated;
      }
      return withTask(dated, task.id, (current) => refreshed(current, update));
    },
  });
};

export const isResolved = (graph: Graph, threadId: string): boolean =>
  pipe(
    taskOf(graph, threadId),
    Option.flatMap((task) =>
      pipe(
        task.threads,
        Arr.findFirst((thread) => thread.id === threadId),
      ),
    ),
    Option.exists((thread) => Predicate.isString(thread.resolvedAt)),
  );

/** @hime5 mstyle.hooks.lib.task-graph.resolve-update */
export interface ResolveUpdate {
  readonly threadId: string;
  readonly result: string;
  readonly at: string;
}

const closed = (current: GraphTask, update: ResolveUpdate): GraphTask => {
  const threads = pipe(
    current.threads,
    Arr.map((thread) => {
      if (thread.id === update.threadId) {
        return { ...thread, resolvedAt: update.at };
      }
      return thread;
    }),
  );
  const finished = pipe(
    threads,
    Arr.every((thread) => Predicate.isString(thread.resolvedAt)),
  );
  if (!finished || current.status === "done") {
    return { ...current, threads };
  }
  const { now: _now, ask: _ask, since: _since, ...rest } = current;
  return {
    ...rest,
    threads,
    status: "done",
    result: update.result,
    updatedAt: update.at,
  };
};

export const applyResolved = (graph: Graph, update: ResolveUpdate): Option.Option<Graph> =>
  pipe(
    taskOf(graph, update.threadId),
    Option.filter((task) => task.status !== "sched" && !isResolved(graph, update.threadId)),
    Option.map((task) =>
      withTask({ ...graph, generatedAt: update.at }, task.id, (current) => closed(current, update)),
    ),
  );
