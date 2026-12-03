import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem, Path, Schema, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { SESSIONS_DIR } from "./lib/principle-guard.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
const DENY = '"permissionDecision":"deny"';
const PRINCIPLE = "/r/plugins/mstyle-principles/skills/principle-measure/SKILL.md";
const OPENED = "opened-session";

const pluginData = Effect.fn("pluginData")(function* pluginData() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-principles-" });
  yield* fs.makeDirectory(path.join(dir, SESSIONS_DIR));
  yield* fs.writeFileString(path.join(dir, SESSIONS_DIR, OPENED), "");
  return dir;
});

const guarded = Effect.fn("guarded")(function* guarded(session: string) {
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const data = yield* pluginData();
  const text = yield* encodeJson({
    session_id: session,
    transcript_path: "/t.jsonl",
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
  test.effect("denies an edit of a principle outside a principle session", () =>
    Effect.gen(function* denies() {
      const output = yield* guarded("other-session");

      expect(output).toStrictEqual(expect.stringContaining(DENY));
    }),
  );

  test.effect("allows it in a session the owner opened with the entry command", () =>
    Effect.gen(function* allows() {
      const output = yield* guarded(OPENED);

      expect(output).toBe("");
    }),
  );
});
