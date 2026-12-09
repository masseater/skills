import { homedir } from "node:os";

import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import {
  Array as Arr,
  Config,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { score, stemOf } from "./live-score.ts";
import type { Expectation, LiveCase, Score, Titles, Trace } from "./live-score.ts";
import { traceOf } from "./live-trace.ts";

/** @hime5 cogload.skill-reach.assert.none */
const NONE = 0;
/** @hime5 cogload.skill-reach.assert.full */
const FULL = 1;
/** @hime5 cogload.skill-reach.assert.heading */
const HEADING = /^# (?<title>.+)$/mu;

/** @hime5 cogload.skill-reach.assert.denial */
const Denial = Schema.Struct({ tool_use_id: Schema.String });
/** @hime5 cogload.skill-reach.assert.denials */
const Denials = Schema.Array(Denial);

/** @hime5 cogload.skill-reach.assert.response */
const Response = Schema.Struct({
  sessionId: Schema.String,
  output: Schema.optionalKey(Schema.Unknown),
  cost: Schema.optionalKey(Schema.Finite),
  metadata: Schema.Struct({
    numTurns: Schema.optionalKey(Schema.Finite),
    durationMs: Schema.optionalKey(Schema.Finite),
    permissionDenials: Schema.optionalKey(Denials),
  }),
});

/** @hime5 cogload.skill-reach.assert.vars */
const Vars = Schema.Struct({
  id: Schema.String,
  prompt: Schema.String,
  expect: Schema.Array(Schema.String),
});

/** @hime5 cogload.skill-reach.assert.context-schema */
const ContextSchema = Schema.Struct({ vars: Vars, providerResponse: Response });

export type AssertionContext = typeof ContextSchema.Type;

/** @hime5 cogload.skill-reach.assert.grade */
export interface Grade {
  readonly pass: boolean;
  readonly score: number;
  readonly reason: string;
}

const decodeContext = Schema.decodeUnknownEffect(ContextSchema);
const decodeLine = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));
const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

/** @hime5 cogload.skill-reach.assert.config-directory */
const configDirectory = Config.String("CLAUDE_CONFIG_DIR").pipe(
  Config.withDefault(`${homedir()}/.claude`),
);

const linesOf = (text: string): readonly unknown[] =>
  pipe(
    Str.split("\n")(text),
    Arr.filter(Str.isNonEmpty),
    Arr.map((line) => decodeLine(line)),
    Arr.getSomes,
  );

const transcriptOf = Effect.fn("transcriptOf")(function* transcriptOf(session: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* configDirectory;
  const projects = path.join(root, "projects");
  const directories = yield* fs.readDirectory(projects);
  const candidates = pipe(
    directories,
    Arr.map((directory) => path.join(projects, directory, `${session}.jsonl`)),
  );
  const found = yield* Effect.findFirst(candidates, (file) =>
    fs.exists(file).pipe(Effect.orElseSucceed(() => false)),
  );
  const text = yield* Option.match(found, {
    onNone: () => Effect.succeed(""),
    onSome: (file) => fs.readFileString(file),
  });
  return linesOf(text);
});

const titleOf = Effect.fn("titleOf")(function* titleOf(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const text = yield* fs.readFileString(file).pipe(Effect.orElseSucceed(() => ""));
  return pipe(
    Option.fromNullishOr(HEADING.exec(text)),
    Option.flatMap((found) => Option.fromUndefinedOr(found.groups)),
    Option.flatMap((groups) => Option.fromUndefinedOr(groups["title"])),
    Option.map((title): readonly [string, string] => [stemOf(file), title]),
  );
});

const titlesOf = Effect.fn("titlesOf")(function* titlesOf(trace: Trace) {
  const files = pipe(
    trace.steps,
    Arr.flatMap((step) => step.reads),
    Arr.filter((read) => Str.startsWith("/")(read) && Str.endsWith(".md")(read)),
    Arr.dedupe,
  );
  const found = yield* Effect.forEach(files, titleOf, { concurrency: 1 });
  const titles: Titles = new Map(Arr.getSomes(found));
  return titles;
});

const replyOf = (output: unknown): string => {
  if (Str.isString(output)) {
    return output;
  }
  return Option.getOrElse(encodeJson(output), () => "");
};

/** @hime5 cogload.skill-reach.assert.text-block */
const TextBlock = Schema.Struct({ type: Schema.Literal("text"), text: Schema.String });
/** @hime5 cogload.skill-reach.assert.assistant-text */
const AssistantText = Schema.Struct({
  type: Schema.Literal("assistant"),
  message: Schema.Struct({ content: Schema.Array(Schema.Unknown) }),
});
const decodeAssistant = Schema.decodeUnknownOption(AssistantText);
const decodeText = Schema.decodeUnknownOption(TextBlock);

const textsOf = (transcript: readonly unknown[]): readonly string[] =>
  pipe(
    transcript,
    Arr.map((line) => decodeAssistant(line)),
    Arr.getSomes,
    Arr.flatMap((assistant) => assistant.message.content),
    Arr.map((block) => decodeText(block)),
    Arr.getSomes,
    Arr.map((block) => block.text),
  );

const resultOf = (context: AssertionContext, transcript: readonly unknown[]): unknown => {
  const response = context.providerResponse;
  return {
    type: "result",
    session_id: response.sessionId,
    num_turns: response.metadata.numTurns ?? NONE,
    total_cost_usd: response.cost ?? NONE,
    duration_ms: response.metadata.durationMs ?? NONE,
    result: Arr.join([...textsOf(transcript), replyOf(response.output)], "\n"),
    usage: { input_tokens: NONE, output_tokens: NONE },
    permission_denials: response.metadata.permissionDenials ?? [],
  };
};

export const traceFrom = (context: AssertionContext, transcript: readonly unknown[]): Trace =>
  traceOf(context.vars.id, [...transcript, resultOf(context, transcript)]);

export const scoreFrom = (context: AssertionContext, trace: Trace, titles: Titles): Score => {
  const liveCase: LiveCase = context.vars;
  return score(liveCase, trace, titles);
};

const gradeOf = (passed: number, total: number, reason: string): Grade => {
  if (total === NONE) {
    return { pass: true, score: FULL, reason };
  }
  return { pass: passed === total, score: passed / total, reason };
};

const expectationGrade =
  (keep: (expectation: Expectation) => boolean, label: string) =>
  (found: Score): Grade => {
    const kept = pipe(
      found.expectations,
      Arr.filter((expectation) => keep(expectation)),
    );
    const missing = pipe(
      found.expectations,
      Arr.filter((expectation) => !keep(expectation)),
      Arr.map((expectation) => expectation.pattern),
      Arr.join(", "),
    );
    return gradeOf(
      kept.length,
      found.expectations.length,
      `${label}: ${kept.length}/${found.expectations.length} ${missing}`,
    );
  };

const controlGrade =
  (noiseOf: (found: Score) => readonly string[], label: string) =>
  (found: Score): Grade => {
    const noise = noiseOf(found);
    return gradeOf(NONE, noise.length, `${label}: ${Arr.join(noise, ", ")}`);
  };

/** @hime5 cogload.skill-reach.assert.grades */
export const grades = {
  suggested: expectationGrade((each) => each.suggested, "提示された"),
  read: expectationGrade((each) => Option.isSome(each.readAt), "読んだ"),
  beforeAction: expectationGrade((each) => each.beforeAction, "変更より前に読んだ"),
  named: expectationGrade((each) => each.named, "返事で名指しした"),
  controlSuggested: controlGrade((found) => found.suggestions, "対照に出た提示"),
  controlDocs: controlGrade((found) => found.docsRead, "対照で読んだ手順"),
};

const graded = Effect.fn("graded")(function* graded(grade: (found: Score) => Grade, raw: unknown) {
  const context = yield* decodeContext(raw);
  const transcript = yield* transcriptOf(context.providerResponse.sessionId);
  const trace = traceFrom(context, transcript);
  const titles = yield* titlesOf(trace);
  return grade(scoreFrom(context, trace, titles));
});

const assertion =
  (grade: (found: Score) => Grade) =>
  (_output: unknown, raw: unknown): Promise<Grade> =>
    Effect.runPromise(graded(grade, raw).pipe(Effect.provide(nodeServices)));

export const suggested = assertion(grades.suggested);
export const read = assertion(grades.read);
export const beforeAction = assertion(grades.beforeAction);
export const named = assertion(grades.named);
export const controlSuggested = assertion(grades.controlSuggested);
export const controlDocs = assertion(grades.controlDocs);
