import { Array as Arr, Config, Effect, Option, Schema, String as Str, pipe } from "effect";

import { blockWhen, localBin, readHookInput, runCommand, runHook } from "./lib/env.ts";
import { HookPlatform } from "./lib/platform.ts";

const HookInput = Schema.Struct({
  tool_input: Schema.Struct({
    text: Schema.optional(Schema.String),
    file_path: Schema.optional(Schema.String),
  }),
});

const LINTED = [".md", ".tsx"];
const TEXTLINT = "node_modules/textlint/bin/textlint.js";
const textlintConfig = Config.option(Config.String("REPO_GATES_TEXTLINT_CONFIG"));

const isLinted = (file: string): boolean =>
  pipe(
    LINTED,
    Arr.some((extension) => Str.endsWith(extension)(file)),
  );

const lint = Effect.fn("lint")(function* lint(configText: string, file: string) {
  const platform = yield* HookPlatform;
  const vpx = yield* localBin("vpx");
  const config = yield* platform.writeTempFile("textlintrc.json", configText);
  const result = yield* runCommand(vpx, [TEXTLINT, "--config", config, file]);
  if (!result.succeeded) {
    yield* blockWhen([result.output]);
  }
}, Effect.scoped);

const lintMessage = Effect.fn("lintMessage")(function* lintMessage(
  configText: string,
  text: string,
) {
  const platform = yield* HookPlatform;
  const file = yield* platform.writeTempFile("message.md", text);
  yield* lint(configText, file);
}, Effect.scoped);

runHook(
  Effect.gen(function* textlint() {
    const configured = yield* textlintConfig;
    if (Option.isNone(configured)) {
      return;
    }
    const configText = configured.value;
    const { tool_input: input } = yield* readHookInput(HookInput);
    const edited = pipe(Option.fromUndefinedOr(input.file_path), Option.filter(isLinted));
    yield* Option.match(Option.fromUndefinedOr(input.text), {
      onNone: () => Effect.void,
      onSome: (text) => lintMessage(configText, text),
    });
    yield* Option.match(edited, {
      onNone: () => Effect.void,
      onSome: (file) => lint(configText, file),
    });
  }),
);
