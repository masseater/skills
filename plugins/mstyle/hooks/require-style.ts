import { tmpdir } from "node:os";

import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";

import { readsStyleNow, styleRequirement, isSkillTool, styleRead } from "./lib/require-style.ts";
import { PreToolUseOutput, denial } from "./lib/tool-call.ts";

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const RequireInput = Schema.Struct({
  tool_name: emptyString,
  session_id: emptyString,
  transcript_path: emptyString,
  tool_input: Schema.optionalKey(Schema.Unknown),
});

type Input = typeof RequireInput.Type;

const MARKER_DIR = "mstyle-read";

const transcriptReadsStyle = Effect.fn("transcriptReadsStyle")(function* transcriptReadsStyle(
  transcript: string,
) {
  const fs = yield* FileSystem.FileSystem;
  if (Str.isEmpty(transcript) || !(yield* fs.exists(transcript))) {
    return false;
  }
  const text = yield* fs.readFileString(transcript);
  return styleRead(text);
});

const marked = Effect.fn("marked")(function* marked(dir: string, marker: string) {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory(dir, { recursive: true });
  yield* fs.writeFileString(marker, "");
});

const markerOf = Effect.fn("markerOf")(function* markerOf(session: string) {
  const path = yield* Path.Path;
  const dir = path.join(tmpdir(), MARKER_DIR);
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

const remembered = Effect.fn("remembered")(function* remembered(input: Input) {
  const { dir, marker } = yield* markerOf(input.session_id);
  const readsNow =
    readsStyleNow(input.tool_name, input.tool_input) && Str.isNonEmpty(input.session_id);
  yield* Effect.when(marked(dir, marker), Effect.succeed(readsNow));
  const known = yield* knownSession(input.session_id, marker);
  if (known) {
    return true;
  }
  const read = yield* transcriptReadsStyle(input.transcript_path);
  const remembers = read && Str.isNonEmpty(input.session_id);
  yield* Effect.when(marked(dir, marker), Effect.succeed(remembers));
  return read;
});

runHook("mstyle")(
  Effect.gen(function* requireStyle() {
    const input = yield* readHookInput(RequireInput);
    const read = isSkillTool(input.tool_name) || (yield* remembered(input));
    yield* Option.match(styleRequirement(input.tool_name, read), {
      onNone: () => Effect.void,
      onSome: (reason) => writeHookOutput(PreToolUseOutput)(denial(reason)),
    });
  }),
);
