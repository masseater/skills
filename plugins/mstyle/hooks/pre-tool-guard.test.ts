import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem, Path, Schema, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
/** @hime5 mstyle.hooks.pre-tool-guard.test.no-verify */
const NO_VERIFY = ["--no", "verify"].join("-");
/** @hime5 mstyle.hooks.pre-tool-guard.test.principles-on */
const PRINCIPLES_ON = '{"enabledPlugins":{"mstyle-principles@masseater":true}}';
/** @hime5 mstyle.hooks.pre-tool-guard.test.deny */
const DENY = '"permissionDecision":"deny"';
/** @hime5 mstyle.hooks.pre-tool-guard.test.call */
const CALL = {
  session_id: "s",
  transcript_path: "/t.jsonl",
  cwd: "/",
  hook_event_name: "PreToolUse",
  tool_use_id: "t",
};

const configDir = Effect.fn("configDir")(function* configDir(settings: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-config-" });
  yield* fs.writeFileString(path.join(dir, "settings.json"), settings);
  return dir;
});

const guarded = Effect.fn("guarded")(function* guarded(input: object, settings: string) {
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const dir = yield* configDir(settings);
  const text = yield* encodeJson({ ...CALL, ...input });
  const entry = path.join(import.meta.dirname, "pre-tool-guard.ts");
  return yield* spawner.string(
    ChildProcess.make(process.execPath, [entry], {
      stdin: Stream.make(text).pipe(Stream.encodeText),
      env: { CLAUDE_CONFIG_DIR: dir, CLAUDE_PROJECT_DIR: dir },
      extendEnv: true,
    }),
  );
});

const bash = (command: string): { readonly tool_name: string; readonly tool_input: object } => ({
  tool_name: "Bash",
  tool_input: { command },
});

layer(nodeServices)("pre-tool-guard.ts: the hook command Claude Code runs", (test) => {
  test.effect("denies a bypass and still runs the AI Gateway guard", () =>
    Effect.gen(function* denies() {
      const bypass = yield* guarded(bash(`git push ${NO_VERIFY}`), PRINCIPLES_ON);
      const gateway = yield* guarded(
        bash("curl -X POST https://api.cloudflare.com/client/v4/accounts/a/ai/run/@cf/m"),
        PRINCIPLES_ON,
      );

      expect([bypass, gateway]).toStrictEqual([
        expect.stringContaining(DENY),
        expect.stringContaining("cf-aig-gateway-id"),
      ]);
    }),
  );

  test.effect("prints nothing for ordinary work", () =>
    Effect.gen(function* ordinary() {
      const output = yield* guarded(bash("git push -u origin HEAD"), PRINCIPLES_ON);

      expect(output).toBe("");
    }),
  );

  test.effect("stops work while the principles plugin is off", () =>
    Effect.gen(function* stops() {
      const output = yield* guarded(
        { tool_name: "Edit", tool_input: { file_path: "/r/a.ts" } },
        "{}",
      );

      expect(output).toStrictEqual(expect.stringContaining("mstyle-principles"));
      expect(output).toStrictEqual(expect.stringContaining(DENY));
    }),
  );
});
