import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Path,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
/** @hime5 mstyle.hooks.session-start-style.test.principles-on */
const PRINCIPLES_ON = '{"enabledPlugins":{"mstyle-principles@masseater":true}}';
/** @hime5 mstyle.hooks.session-start-style.test.instruction */
const INSTRUCTION = "mstyle スキルを読むこと。";

const transcriptLines = (dir: string): readonly object[] => [
  {
    type: "assistant",
    message: {
      content: [{ type: "tool_use", id: "a", name: "Skill", input: { skill: "mstyle:mstyle" } }],
    },
  },
  {
    type: "user",
    isMeta: true,
    uuid: "meta-a",
    sourceToolUseID: "a",
    message: {
      content: [{ type: "text", text: `Base directory for this skill: ${dir}\n\n# mstyle` }],
    },
  },
];

const sessionDir = Effect.fn("sessionDir")(function* sessionDir(calledStyle: boolean) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-start-" });
  yield* fs.writeFileString(path.join(dir, "settings.json"), PRINCIPLES_ON);
  const entryDir = path.join(import.meta.dirname, "..", "skills", "mstyle");
  const called = Arr.filter(transcriptLines(entryDir), () => calledStyle);
  const lines = yield* Effect.forEach(called, (line) => encodeJson(line), { concurrency: 1 });
  yield* fs.writeFileString(path.join(dir, "session.jsonl"), `${Arr.join(lines, "\n")}\n`);
  return dir;
});

const started = Effect.fn("started")(function* started(source: string, calledStyle: boolean) {
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const dir = yield* sessionDir(calledStyle);
  const text = yield* encodeJson({
    session_id: "session",
    transcript_path: path.join(dir, "session.jsonl"),
    cwd: dir,
    hook_event_name: "SessionStart",
    source,
  });
  const env = {
    CLAUDE_CONFIG_DIR: dir,
    CLAUDE_PROJECT_DIR: dir,
    CLAUDE_PLUGIN_DATA: path.join(dir, "data"),
  };
  const entry = path.join(import.meta.dirname, "session-start-style.ts");
  return yield* spawner.string(
    ChildProcess.make(process.execPath, [entry], {
      stdin: Stream.make(text).pipe(Stream.encodeText),
      env,
      extendEnv: true,
    }),
  );
});

layer(nodeServices)("session-start-style.ts: the hook command Claude Code runs", (test) => {
  test.effect("leaves the entry skill to skill-refresh after a compaction once it was called", () =>
    Effect.gen(function* compacted() {
      const calledThenCompacted = yield* started("compact", true);
      const neverCalled = yield* started("compact", false);
      const resumed = yield* started("resume", true);

      expect(
        pipe(
          [calledThenCompacted, neverCalled, resumed],
          Arr.map((output) => Str.includes(INSTRUCTION)(output)),
        ),
      ).toStrictEqual([false, true, true]);
    }),
  );
});
