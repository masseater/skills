import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

import { targetsIn } from "./repositories.ts";
import type { Repositories } from "./repositories.ts";
import type { TelemetryEvent } from "./telemetry.ts";
import { transcriptEvents } from "./transcript-events.ts";

/** @hime5 mstyle.hooks.lib.batch-events.sequential */
const sequential = { concurrency: 1 } as const;

/** @hime5 mstyle.hooks.lib.batch-events.tool-spool */
const ToolSpool = Schema.Struct({
  at: Schema.String,
  kind: Schema.Literal("tool"),
  tool: Schema.String,
  paths: Schema.Array(Schema.String),
});
/** @hime5 mstyle.hooks.lib.batch-events.skill-spool */
const SkillSpool = Schema.Struct({
  at: Schema.String,
  kind: Schema.Literal("skill"),
  name: Schema.String,
});
/** @hime5 mstyle.hooks.lib.batch-events.injected-spool */
const InjectedSpool = Schema.Struct({
  at: Schema.String,
  kind: Schema.Literal("injected"),
  name: Schema.String,
  sha: Schema.String,
  source: Schema.String,
});
/** @hime5 mstyle.hooks.lib.batch-events.spool-line */
const SpoolLine = Schema.Union([ToolSpool, SkillSpool, InjectedSpool]);
const decodeSpool = Schema.decodeUnknownOption(Schema.fromJsonString(SpoolLine));

const spooledEvent = Effect.fn("spooledEvent")(function* spooledEvent(
  repositories: Repositories,
  line: string,
) {
  const event = decodeSpool(line);
  if (Option.isNone(event)) {
    return Option.none<TelemetryEvent>();
  }
  if (event.value.kind !== "tool") {
    return Option.some<TelemetryEvent>(event.value);
  }
  const { at, tool, paths } = event.value;
  const targets = yield* targetsIn(repositories, paths);
  return Option.some<TelemetryEvent>({ at, kind: "tool", tool, targets });
});

const resolvedTargets = Effect.fn("resolvedTargets")(function* resolvedTargets(
  repositories: Repositories,
  event: TelemetryEvent,
) {
  if (event.kind !== "instructions") {
    return event;
  }
  const paths = pipe(
    event.targets,
    Arr.map((target) => target.path),
  );
  const targets = yield* targetsIn(repositories, paths);
  return { kind: "instructions", targets } satisfies TelemetryEvent;
});

/** @internal */
export const batchEvents = Effect.fn("batchEvents")(function* batchEvents(
  repositories: Repositories,
  spool: string,
  transcript: string,
) {
  const lines = pipe(Str.split("\n")(spool), Arr.filter(Str.isNonEmpty));
  const spooled = yield* Effect.forEach(
    lines,
    (line) => spooledEvent(repositories, line),
    sequential,
  );
  const files = transcriptEvents(transcript, (file) => ({ path: file }));
  const resolved = yield* Effect.forEach(
    files,
    (event) => resolvedTargets(repositories, event),
    sequential,
  );
  return [...Arr.getSomes(spooled), ...resolved];
});
