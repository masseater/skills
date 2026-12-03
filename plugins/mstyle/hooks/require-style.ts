import { tmpdir } from "node:os";

import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";
import type { Stdio } from "effect";

import { readsStyleNow, styleRequirement, isSkillTool, styleRead } from "./lib/require-style.ts";
import { readsUsecaseNow, usecaseRead, usecaseRequirement } from "./lib/require-usecase.ts";
import { PreToolUseOutput, denial } from "./lib/tool-call.ts";

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const RequireInput = Schema.Struct({
  tool_name: emptyString,
  session_id: emptyString,
  transcript_path: emptyString,
  tool_input: Schema.optionalKey(Schema.Unknown),
});

type Input = typeof RequireInput.Type;

interface Gate {
  readonly dir: string;
  readonly readsNow: (toolName: string, toolInput: unknown) => boolean;
  readonly readIn: (transcript: string) => boolean;
}

const STYLE: Gate = { dir: "mstyle-read", readsNow: readsStyleNow, readIn: styleRead };
const USECASE: Gate = {
  dir: "mstyle-usecase-read",
  readsNow: readsUsecaseNow,
  readIn: usecaseRead,
};

const transcriptReads = Effect.fn("transcriptReads")(function* transcriptReads(
  gate: Gate,
  transcript: string,
) {
  const fs = yield* FileSystem.FileSystem;
  if (Str.isEmpty(transcript) || !(yield* fs.exists(transcript))) {
    return false;
  }
  const text = yield* fs.readFileString(transcript);
  return gate.readIn(text);
});

const marked = Effect.fn("marked")(function* marked(dir: string, marker: string) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory(dir, { recursive: true });
  yield* fs.writeFileString(marker, "");
});

const markerOf = Effect.fn("markerOf")(function* markerOf(gate: Gate, session: string) {
  const path = yield* Path.Path;
  const dir = path.join(tmpdir(), gate.dir);
  return { dir, marker: path.join(dir, session) };
});

const knownSession = Effect.fn("knownSession")(function* knownSession(
  session: string,
  marker: string,
) {
  if (Str.isEmpty(session)) {
    return false;
  }
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.exists(marker);
});

const remembered = Effect.fn("remembered")(function* remembered(gate: Gate, input: Input) {
  const { dir, marker } = yield* markerOf(gate, input.session_id);
  const hasSession = Str.isNonEmpty(input.session_id);
  const readsNow = gate.readsNow(input.tool_name, input.tool_input) && hasSession;
  yield* Effect.when(marked(dir, marker), Effect.succeed(readsNow));
  if (yield* knownSession(input.session_id, marker)) {
    return true;
  }
  const read = yield* transcriptReads(gate, input.transcript_path);
  yield* Effect.when(marked(dir, marker), Effect.succeed(read && hasSession));
  return read;
});

const denied = (reason: Option.Option<string>): Effect.Effect<void, never, Stdio.Stdio> =>
  Option.match(reason, {
    onNone: () => Effect.void,
    onSome: (text) => writeHookOutput(PreToolUseOutput)(denial(text)),
  });

runHook("mstyle")(
  Effect.gen(function* requireStyle() {
    const input = yield* readHookInput(RequireInput);
    const styled = isSkillTool(input.tool_name) || (yield* remembered(STYLE, input));
    const unstyled = styleRequirement(input.tool_name, styled);
    if (Option.isSome(unstyled)) {
      return yield* denied(unstyled);
    }
    const playbook = yield* remembered(USECASE, input);
    return yield* denied(usecaseRequirement(input.tool_name, playbook));
  }),
);
