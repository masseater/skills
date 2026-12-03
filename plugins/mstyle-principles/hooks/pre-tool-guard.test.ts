import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Effect, FileSystem, Path, Schema, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
const DENY = '"permissionDecision":"deny"';
const PRINCIPLE = "/r/plugins/mstyle-principles/skills/principle-measure/SKILL.md";
const OPENED =
  '{"type":"user","origin":{"kind":"human"},"message":{"content":"/do-principle 計測の原則を直す"}}';

const transcriptOf = Effect.fn("transcriptOf")(function* transcriptOf(lines: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-principles-" });
  const file = path.join(dir, "session.jsonl");
  yield* fs.writeFileString(file, lines);
  return file;
});

const guarded = Effect.fn("guarded")(function* guarded(lines: string) {
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const transcript = yield* transcriptOf(lines);
  const text = yield* encodeJson({
    tool_name: "Edit",
    tool_input: { file_path: PRINCIPLE },
    transcript_path: transcript,
  });
  const entry = path.join(import.meta.dirname, "pre-tool-guard.ts");
  return yield* spawner.string(
    ChildProcess.make(process.execPath, [entry], {
      stdin: Stream.make(text).pipe(Stream.encodeText),
    }),
  );
});

layer(nodeServices)("pre-tool-guard.ts: the hook command Claude Code runs", (test) => {
  test.effect("denies an edit of a principle outside a principle session", () =>
    Effect.gen(function* denies() {
      const output = yield* guarded('{"type":"user","message":{"content":"直して"}}');
      expect(output).toStrictEqual(expect.stringContaining(DENY));
    }),
  );

  test.effect("allows it once the owner typed the entry command", () =>
    Effect.gen(function* allows() {
      const output = yield* guarded(`${OPENED}\n`);
      expect(output).toBe("");
    }),
  );
});
