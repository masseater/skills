import { defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { HookInput } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Effect, Option, Path, Record as Rec, pipe } from "effect";
import { Digest } from "effect/crypto";

import {
  OPERATIONS_INSTRUCTION,
  OPERATIONS_SKILL,
  isCoordinator,
  quietly,
  principlesPresent,
  entrySkillFile,
  readEntry,
  recordInjected,
  startOutput,
  STYLE_SKILL,
  keyOf,
  withInvokedSkills,
} from "./lib/index.ts";

/** @hime5 mstyle.hooks.session-start-style.input */
type Input = HookInput<"SessionStart">;

/** @hime5 mstyle.hooks.session-start-style.called */
interface Called {
  readonly style: boolean;
  readonly operations: boolean;
}

/** @hime5 mstyle.hooks.session-start-style.none-called */
const NONE_CALLED: Called = { style: false, operations: false };

const calledBefore = Effect.fn("calledBefore")(function* calledBefore(input: Input, file: string) {
  if (input.source !== "compact") {
    return NONE_CALLED;
  }
  const path = yield* Path.Path;
  const skills = path.dirname(path.dirname(file));
  const styleKey = keyOf(path.join(skills, STYLE_SKILL));
  const operationsKey = keyOf(path.join(skills, OPERATIONS_SKILL));
  const found = yield* withInvokedSkills(input.session_id, input.transcript_path, (state) =>
    Effect.succeed([
      { style: Rec.has(state.skills, styleKey), operations: Rec.has(state.skills, operationsKey) },
      state,
    ] as const),
  );
  return Option.getOrElse(found, () => NONE_CALLED);
});

const instructions = (entry: string, coordinator: boolean, called: Called): readonly string[] =>
  pipe(
    [
      Option.liftPredicate(entry, () => !called.style),
      Option.liftPredicate(OPERATIONS_INSTRUCTION, () => coordinator && !called.operations),
    ],
    Arr.getSomes,
  );

const sourceOf = (input: Input, coordinator: boolean): string =>
  Option.match(
    Option.liftPredicate(input.source, () => coordinator),
    {
      onNone: () => input.source,
      onSome: (source) => `${source}:coordinator`,
    },
  );

const plannedLines = Effect.fn("plannedLines")(function* plannedLines(
  input: Input,
  file: string,
  entry: string,
) {
  const coordinator = yield* isCoordinator().pipe(Effect.orElseSucceed(() => false));
  const called = yield* calledBefore(input, file).pipe(Effect.orElseSucceed(() => NONE_CALLED));
  return { coordinator, lines: instructions(entry, coordinator, called) };
});

/**
 * @hime5 mstyle.hooks.session-start-style.session-start-style
 * @internal
 */
export const sessionStartStyle = defineHook({
  entry: import.meta.url,
  on: { SessionStart: {} },
  timeout: 10,
  run: (input) =>
    Effect.gen(function* starting() {
      const principles = yield* principlesPresent();
      const file = yield* entrySkillFile();
      const entry = yield* readEntry(file);
      if (!principles) {
        return startOutput(principles, entry);
      }
      const { coordinator, lines } = yield* plannedLines(input, file, entry.context);
      if (Arr.isReadonlyArrayEmpty(lines)) {
        return {};
      }
      yield* quietly(
        recordInjected(input.session_id, {
          name: STYLE_SKILL,
          sha: entry.sha,
          source: sourceOf(input, coordinator),
        }),
      );
      return startOutput(principles, { ...entry, context: Arr.join(lines, "\n") });
    }),
});

if (import.meta.main) {
  runHookWithServices(sessionStartStyle, {
    serviceName: "mstyle",
    services: Digest.layerWebCrypto,
  });
}
