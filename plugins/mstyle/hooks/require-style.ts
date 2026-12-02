import { tmpdir } from "node:os";

import { readHookInput, runHook, writeHookOutput } from "@r_masseater/masseater-utils/plugin-kit";
import { Effect, FileSystem, Option, Path, Schema, String as Str } from "effect";

import { decide, isSkillTool, styleRead } from "./lib/require-style.ts";
import { PreToolUseOutput, denial } from "./lib/tool-call.ts";

const emptyString = Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("")));

const RequireInput = Schema.Struct({
  tool_name: emptyString,
  session_id: emptyString,
  transcript_path: emptyString,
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

const remembered = Effect.fn("remembered")(function* remembered(input: Input) {
  const fs = yield* FileSystem.FileSystem;
  const { dir, marker } = yield* markerOf(input.session_id);
  const known = Str.isNonEmpty(input.session_id) && (yield* fs.exists(marker));
  if (known) {
    return true;
  }
  const read = yield* transcriptReadsStyle(input.transcript_path);
  if (read && Str.isNonEmpty(input.session_id)) {
    yield* marked(dir, marker);
  }
  return read;
});

runHook("mstyle")(
  Effect.gen(function* requireStyle() {
    const input = yield* readHookInput(RequireInput);
    const read = isSkillTool(input.tool_name) || (yield* remembered(input));
    yield* Option.match(decide(input.tool_name, read), {
      onNone: () => Effect.void,
      onSome: (reason) => writeHookOutput(PreToolUseOutput)(denial(reason)),
    });
  }),
);
