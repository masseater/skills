import { runMain } from "@r_masseater/masseater-utils/node-main";
import type { Option } from "effect";
import { Array as Arr, Console, Effect, Stdio, Stream } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { ScriptFailed, findPrompt, loadPrompts } from "#/lib/prompts.ts";

import { searchLines } from "./search-lines.ts";

/** @hime5 oneshot-prompts.search.search.version */
const VERSION = "0.0.0";

/** @hime5 oneshot-prompts.search.search.search-input */
interface SearchInput {
  readonly level: Option.Option<number>;
  readonly keywords: readonly string[];
}

const showPrompt = Effect.fn("showPrompt")(function* showPrompt({ id }: { readonly id: string }) {
  const prompts = yield* loadPrompts();
  const prompt = yield* findPrompt(prompts, id);
  const stdio = yield* Stdio.Stdio;
  yield* Stream.make(prompt.text).pipe(Stream.run(stdio.stdout()), Effect.orDie);
});

const searchPrompts = Effect.fn("searchPrompts")(function* searchPrompts(input: SearchInput) {
  const prompts = yield* loadPrompts();
  const lines = searchLines(prompts, input.keywords, input.level);
  if (!Arr.isReadonlyArrayNonEmpty(lines)) {
    return yield* ScriptFailed.make({ message: "no prompts matched" });
  }
  yield* Console.log(Arr.join(lines, "\n"));
  return lines;
});

/** @hime5 oneshot-prompts.search.search.show */
const show = Command.make(
  "show",
  { id: Argument.String("id").pipe(Argument.withDescription("The ID of the prompt")) },
  showPrompt,
);

/** @hime5 oneshot-prompts.search.search.search */
const search = Command.make(
  "search",
  {
    level: Flag.Int("level").pipe(
      Flag.withDescription("Only prompts of this level, 1 to 4"),
      Flag.optional,
    ),
    keywords: Argument.String("keywords").pipe(
      Argument.withDescription("Words every listed prompt contains"),
      Argument.variadic(),
    ),
  },
  searchPrompts,
).pipe(Command.withSubcommands([show]));

search.pipe(Command.run({ version: VERSION }), runMain("oneshot-prompts"));
