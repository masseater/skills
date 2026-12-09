import { query } from "@anthropic-ai/claude-agent-sdk";
import type { SDKMessage, SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Console, Effect, Stream } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { ScriptFailed, findPrompt, loadPrompts } from "#/lib/prompts.ts";

import { Effort, Permission, runOptions } from "./run-args.ts";
import type { RunRequest } from "./run-args.ts";

/** @hime5 oneshot-prompts.run-prompt.run.version */
const VERSION = "0.0.0";

const isResult = (message: SDKMessage): message is SDKResultMessage => message.type === "result";

const reasonOf = (cause: unknown): ScriptFailed => {
  if (cause instanceof Error) {
    return ScriptFailed.make({ message: cause.message });
  }
  return ScriptFailed.make({ message: String(cause) });
};

const answerOf = (message: SDKResultMessage): Effect.Effect<string, ScriptFailed> => {
  if (message.subtype === "success" && !message.is_error) {
    return Effect.succeed(message.result);
  }
  return Effect.fail(ScriptFailed.make({ message: `the run ended with ${message.subtype}` }));
};

const runPrompt = Effect.fn("runPrompt")(function* runPrompt(request: RunRequest) {
  const prompts = yield* loadPrompts();
  const prompt = yield* findPrompt(prompts, request.id);
  const last = yield* Stream.fromAsyncIterable(
    query({ prompt: prompt.text, options: runOptions(request) }),
    reasonOf,
  ).pipe(Stream.filter(isResult), Stream.runLast);
  const message = yield* Effect.fromOption(last).pipe(
    Effect.mapError(() => ScriptFailed.make({ message: "the run ended without a result" })),
  );
  const answer = yield* answerOf(message);
  yield* Console.log(answer);
});

/** @hime5 oneshot-prompts.run-prompt.run.command */
const command = Command.make(
  "run",
  {
    model: Flag.String("model").pipe(Flag.withDescription("haiku, opus, mythos or a model ID")),
    effort: Flag.Literals("effort", Effort.literals).pipe(
      Flag.withDescription("The effort level"),
      Flag.optional,
    ),
    permissionMode: Flag.Literals("permission-mode", Permission.literals).pipe(
      Flag.withDescription("The permission mode of the run"),
      Flag.optional,
    ),
    id: Argument.String("id").pipe(Argument.withDescription("The ID of the prompt")),
  },
  runPrompt,
);

command.pipe(Command.run({ version: VERSION }), runMain("oneshot-prompts"));
