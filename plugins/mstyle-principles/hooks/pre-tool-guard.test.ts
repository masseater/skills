import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Path, Schema, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
/** @hime5 mstyle-principles.hooks.pre-tool-guard.test.deny */
const DENY = '"permissionDecision":"deny"';
/** @hime5 mstyle-principles.hooks.pre-tool-guard.test.principle */
const PRINCIPLE = "/r/plugins/mstyle-principles/skills/principle-measure/SKILL.md";
/** @hime5 mstyle-principles.hooks.pre-tool-guard.test.enable */
const ENABLE =
  "<command-message>mstyle-principles:do-principle</command-message>\n<command-name>/mstyle-principles:do-principle</command-name>\n<command-args>enable</command-args>";

const promptLine = Effect.fn("promptLine")(function* promptLine(content: string) {
  return yield* encodeJson({ type: "user", message: { role: "user", content } });
});

const transcriptWith = Effect.fn("transcriptWith")(function* transcriptWith(
  prompts: readonly string[],
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-principles-" });
  const file = path.join(dir, "session.jsonl");
  const lines = yield* Effect.forEach(prompts, promptLine, { concurrency: 1 });
  yield* fs.writeFileString(file, `${Arr.join(lines, "\n")}\n`);
  return file;
});

const guarded = Effect.fn("guarded")(function* guarded(prompts: readonly string[]) {
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const fs = yield* FileSystem.FileSystem;
  const transcript = yield* transcriptWith(prompts);
  const data = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-principles-data-" });
  const text = yield* encodeJson({
    session_id: "s1",
    transcript_path: transcript,
    cwd: "/",
    hook_event_name: "PreToolUse",
    tool_name: "Edit",
    tool_input: { file_path: PRINCIPLE },
    tool_use_id: "t",
  });
  const entry = path.join(import.meta.dirname, "pre-tool-guard.ts");
  return yield* spawner.string(
    ChildProcess.make(process.execPath, [entry], {
      stdin: Stream.make(text).pipe(Stream.encodeText),
      env: { CLAUDE_PLUGIN_DATA: data },
      extendEnv: true,
    }),
  );
});

layer(nodeServices)("pre-tool-guard.ts: the hook command Claude Code runs", (test) => {
  test.effect("denies an edit of a principle in a session where the owner did not enable", () =>
    Effect.gen(function* denies() {
      const output = yield* guarded(["原則を直して"]);

      expect(output).toStrictEqual(expect.stringContaining(DENY));
    }),
  );

  test.effect(
    "allows it once the owner's enable is in the transcript, with no other hook run",
    () =>
      Effect.gen(function* allows() {
        const output = yield* guarded([ENABLE, "原則を直して"]);

        expect(output).toBe("");
      }),
  );

  test.effect("denies it again after the owner disables", () =>
    Effect.gen(function* closes() {
      const output = yield* guarded([ENABLE, "/do-principle disable"]);

      expect(output).toStrictEqual(expect.stringContaining(DENY));
    }),
  );
});
