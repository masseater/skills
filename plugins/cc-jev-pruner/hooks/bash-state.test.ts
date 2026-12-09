import { expect, test } from "claude-code/testing";

import { jsonParsed } from "./backend.ts";
import {
  answering,
  archiveWrites,
  hooked,
  MESSAGES,
  resultOf,
  runPlain,
} from "./bash.test.support.ts";
import { Array as Arr, Effect, MutableRef, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-state-test.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.hooks-bash-state-test.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.hooks-bash-state-test.no-room */
const NO_ROOM = 10;
/** @hime5 cc-jev-pruner.hooks-bash-state-test.small-state */
const SMALL_STATE = 6000;
/** @hime5 cc-jev-pruner.hooks-bash-state-test.detail-words */
const DETAIL_WORDS = 4000;
/** @hime5 cc-jev-pruner.hooks-bash-state-test.archive */
const ARCHIVE = ".claude/fast-jev-output/bash-bash-test.txt";

const firstBody = (bodies: readonly string[]): unknown =>
  pipe(
    Arr.head(bodies),
    Option.flatMap((body) => jsonParsed(body)),
    Option.getOrElse((): unknown => ({})),
  );

test("each command reads fresh history and sends it in the request", () =>
  runPlain(
    Effect.gen(function* fresh() {
      const first = yield* hooked();
      const later = [...MESSAGES, { role: "user" as const, text: "Also keep beta.", toolUses: [] }];
      const second = yield* hooked({ messages: () => Promise.resolve(later) });
      const secondBody = Option.getOrElse(Arr.head(second.bodies), () => "");

      expect(firstBody(first.bodies)).toMatchObject({
        state: {
          task: "Continue.\nRun checks.\nBuild now.",
          history: expect.arrayContaining([
            { index: NONE, role: "user", text: "Keep artifact alpha." },
            { index: ONE, role: "assistant", text: "Alpha is needed for deployment." },
          ]),
        },
      });
      expect([
        first.messageReads,
        resultOf(first).stderr,
        pipe(
          first.writes,
          Arr.some(([path]) => Str.includes("bash-test.txt")(path)),
        ),
        second.messageReads,
        Str.includes("Also keep beta.")(secondBody),
      ]).toEqual([ONE, "stderr stays intact", true, ONE, true]);
    }),
  ));

test("the original stays when the history cannot fit", () =>
  runPlain(
    Effect.gen(function* noRoom() {
      const run = yield* hooked({ options: { maxStateTokens: NO_ROOM } });

      expect([
        run.trimmed.answer === run.original,
        run.bodies.length,
        archiveWrites(run).length,
      ]).toEqual([true, NONE, NONE]);
    }),
  ));

test("the original stays when reading history fails", () =>
  runPlain(
    Effect.gen(function* unreadable() {
      const run = yield* hooked({
        messages: () => Promise.reject(new Error("transcript unavailable")),
      });

      expect([
        run.trimmed.answer === run.original,
        run.bodies.length,
        archiveWrites(run).length,
      ]).toEqual([true, NONE, NONE]);
    }),
  ));

test("the original stays when one parallel history request fails", () =>
  runPlain(
    Effect.gen(function* oneFails() {
      const prior = {
        role: "user" as const,
        text: "",
        toolUses: [],
        toolResults: [
          {
            tool_use_id: "prior-read",
            isError: false,
            text: Str.repeat(DETAIL_WORDS)("tool result detail "),
          },
        ],
      };
      const first = MutableRef.make(true);
      const answer = answering(() => NONE);
      const run = yield* hooked({
        options: { maxStateTokens: SMALL_STATE },
        messages: () => Promise.resolve([...MESSAGES, prior]),
        respond: (body) => {
          if (MutableRef.getAndSet(first, false)) {
            return Promise.reject(new Error("network unavailable"));
          }
          return answer(body);
        },
      });

      expect([
        run.trimmed.answer === run.original,
        run.bodies.length > ONE,
        pipe(
          run.writes,
          Arr.filter(([path]) => path === ARCHIVE),
        ).length,
      ]).toEqual([true, true, ONE]);
    }),
  ));
