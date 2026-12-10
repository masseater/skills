import { defineHook, runHook } from "@r_masseater/agent-effect-plugins";
import {
  Array as Arr,
  Config,
  DateTime,
  Duration,
  Effect,
  FileSystem,
  Option,
  Path,
  Predicate,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import {
  readGraph,
  updateGraph,
  quietly,
  CHECKLIST_TOOL,
  GRAPH_PATH,
  RESOLVE_TOOL,
  applyChecklist,
  applyResolved,
  isResolved,
  parseChecklist,
  lastReportLine,
  threadIdFromTranscript,
  fieldsOf,
} from "./lib/index.ts";
import type { Graph } from "./lib/index.ts";

/** @hime5 mstyle.hooks.task-graph.transcript-head-bytes */
const TRANSCRIPT_HEAD_BYTES = 262_144;
/** @hime5 mstyle.hooks.task-graph.verify-after-seconds */
const VERIFY_AFTER_SECONDS = 10;
/** @hime5 mstyle.hooks.task-graph.pad-width */
const PAD_WIDTH = 2;

/** @hime5 mstyle.hooks.task-graph.input */
type Input = Readonly<{
  transcript_path: string;
  hook_event_name: string;
  tool_name: string;
  tool_input: Readonly<Record<string, unknown>>;
}>;

/** @hime5 mstyle.hooks.task-graph.context */
interface Context {
  readonly input: Input;
  readonly path: string;
  readonly threadId: string;
}

const padTwo = (value: number): string => String(value).padStart(PAD_WIDTH, "0");

/** @hime5 mstyle.hooks.task-graph.timestamp */
const timestamp = DateTime.now.pipe(
  Effect.map((now) => {
    const { year, month, day, hours, minutes, seconds } = DateTime.toPartsUtc(now);
    return `${year}-${padTwo(month)}-${padTwo(day)}T${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}Z`;
  }),
);

const readHead = Effect.fn("readHead")(
  function* readHead(file: string) {
    const fs = yield* FileSystem.FileSystem;
    const handle = yield* fs.open(file, { flag: "r" });
    const bytes = yield* handle.readAlloc(TRANSCRIPT_HEAD_BYTES);
    return new TextDecoder().decode(Option.getOrElse(bytes, () => new Uint8Array()));
  },
  Effect.scoped,
  Effect.orElseSucceed(() => ""),
);

const logged = Effect.fn("logged")(function* logged(context: Context, outcome: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(path.dirname(context.path), "hook-log");
  const at = yield* timestamp;
  const { hook_event_name: event, tool_name: tool } = context.input;
  yield* fs.makeDirectory(directory, { recursive: true });
  yield* fs.writeFileString(
    path.join(directory, `${context.threadId}.log`),
    `${at} ${event} ${tool} ${outcome}\n`,
    { flag: "a" },
  );
}, Effect.ignore());

const outcomeOf = (written: boolean, done: string, skipped: string): string => {
  if (written) {
    return done;
  }
  return skipped;
};

const checklistRecorded = Effect.fn("checklistRecorded")(function* checklistRecorded(
  context: Context,
  text: string,
) {
  const checklist = parseChecklist(text);
  if (Option.isNone(checklist)) {
    return;
  }
  const at = yield* timestamp;
  const written = yield* updateGraph(context.path, (graph) =>
    Option.some(
      applyChecklist(graph, { threadId: context.threadId, checklist: checklist.value, at }),
    ),
  );
  yield* logged(context, outcomeOf(written, "checklist written", "checklist skipped"));
});

const titleOf = (graph: Graph, threadId: string): string =>
  pipe(
    graph.tasks,
    Arr.findFirst((task) =>
      pipe(
        task.threads,
        Arr.some((thread) => thread.id === threadId),
      ),
    ),
    Option.map((task) => task.title),
    Option.getOrElse(() => ""),
  );

const resolveWith =
  (report: Option.Option<string>, threadId: string, at: string) =>
  (graph: Graph): Option.Option<Graph> =>
    applyResolved(graph, {
      threadId,
      result: Option.getOrElse(report, () => `${titleOf(graph, threadId)}を終えた。`),
      at,
    });

const verified = Effect.fn("verified")(function* verified(
  context: Context,
  resolve: (graph: Graph) => Option.Option<Graph>,
) {
  yield* Effect.sleep(Duration.seconds(VERIFY_AFTER_SECONDS));
  const graph = yield* readGraph(context.path);
  if (isResolved(graph, context.threadId)) {
    return;
  }
  const again = yield* updateGraph(context.path, resolve);
  const outcome = outcomeOf(
    again,
    "resolve written again after it was overwritten",
    "resolve skipped again",
  );
  yield* logged(context, outcome);
});

const resolveRecorded = Effect.fn("resolveRecorded")(function* resolveRecorded(context: Context) {
  const fs = yield* FileSystem.FileSystem;
  const transcript = yield* fs
    .readFileString(context.input.transcript_path)
    .pipe(Effect.orElseSucceed(() => ""));
  const at = yield* timestamp;
  const resolve = resolveWith(lastReportLine(transcript), context.threadId, at);
  const written = yield* updateGraph(context.path, resolve);
  yield* logged(context, outcomeOf(written, "resolve written", "resolve skipped"));
  yield* verified(context, resolve);
});

const checklistIn = Effect.fn("checklistIn")(function* checklistIn(context: Context) {
  const text = pipe(Rec.get(context.input.tool_input, "text"), Option.filter(Predicate.isString));
  if (Option.isSome(text)) {
    yield* checklistRecorded(context, text.value);
  }
});

const recorded = Effect.fn("recorded")(function* recorded(context: Context) {
  const { tool_name: tool, tool_input: fields } = context.input;
  if (tool === CHECKLIST_TOOL) {
    yield* checklistIn(context);
    return;
  }
  if (tool === RESOLVE_TOOL && Option.contains(Rec.get(fields, "resolved"), true)) {
    yield* resolveRecorded(context);
  }
});

/** @hime5 mstyle.hooks.task-graph.graph-path */
const graphPath = Effect.gen(function* graphPathOf() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Config.String("TASK_GRAPH_PATH").pipe(Config.withDefault(GRAPH_PATH));
  const present = yield* fs.exists(path);
  return Option.liftPredicate(path, () => present);
});

const taskGraph = Effect.fn("taskGraph")(function* taskGraph(input: Input) {
  const found = yield* graphPath;
  if (Option.isNone(found)) {
    return;
  }
  const path = found.value;
  const head = yield* readHead(input.transcript_path);
  const threadId = threadIdFromTranscript(head);
  if (Option.isNone(threadId)) {
    return;
  }
  yield* recorded({ input, path, threadId: threadId.value });
});

/**
 * @hime5 mstyle.hooks.task-graph.task-graph-hook
 * @internal
 */
export const taskGraphHook = defineHook({
  entry: import.meta.url,
  on: {
    PreToolUse: { matcher: "^mcp__hearthbot__set_thread_resolved$", timeout: 45 },
    PostToolUse: { matcher: "^mcp__hearthbot__update_progress_checklist$", timeout: 20 },
  },
  run: (input) =>
    taskGraph({
      transcript_path: input.transcript_path,
      hook_event_name: input.hook_event_name,
      tool_name: input.tool_name,
      tool_input: fieldsOf(input.tool_input),
    }).pipe(quietly, Effect.as({})),
});

if (import.meta.main) {
  runHook(taskGraphHook, "mstyle");
}
