import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Effect, Runtime, Schema, Stream } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { findPrompt, loadPrompts } from "#/lib/prompts.ts";

import { claudeArgs } from "./run-args.ts";
import type { RunRequest } from "./run-args.ts";

const EXIT_SUCCESS = 0;
const VERSION = "0.0.0";

const taggedError = Schema.TaggedError;

class ClaudeExited extends taggedError<ClaudeExited, { readonly brand: unique symbol }>()(
  "ClaudeExited",
  { code: Schema.Finite },
) {
  public override get [Runtime.errorExitCode](): number {
    return this.code;
  }

  public override readonly [Runtime.errorReported] = false;
}

const runPrompt = Effect.fn("runPrompt")(function* runPrompt(request: RunRequest) {
  const prompts = yield* loadPrompts();
  const prompt = yield* findPrompt(prompts, request.id);
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const code = yield* spawner.exitCode(
    ChildProcess.make("claude", claudeArgs(request), {
      stdin: Stream.make(prompt.text).pipe(Stream.encodeText),
      stdout: "inherit",
      stderr: "inherit",
    }),
  );
  if (code !== EXIT_SUCCESS) {
    return yield* ClaudeExited.make({ code });
  }
  return code;
});

const command = Command.make(
  "run",
  {
    model: Flag.String("model").pipe(Flag.withDescription("haiku, opus, mythos or a model ID")),
    effort: Flag.String("effort").pipe(Flag.withDescription("The effort level"), Flag.optional),
    permissionMode: Flag.String("permission-mode").pipe(
      Flag.withDescription("The permission mode of the run"),
      Flag.optional,
    ),
    id: Argument.String("id").pipe(Argument.withDescription("The ID of the prompt")),
  },
  runPrompt,
);

runMain("oneshot-prompts")(Command.run(command, { version: VERSION }));
