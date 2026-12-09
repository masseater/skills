import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Schema,
  String as Str,
} from "effect";

import { TRANSLATED_FIELDS, fieldTexts, translateToolInput } from "./tool-input.ts";

const upper = (text: string): Effect.Effect<string> => Effect.succeed(Str.toUpperCase(text));

/** @hime5 plamo-ja.hooks.lib.tool-input.test.questions */
const QUESTIONS = Option.getOrThrow(Rec.get(TRANSLATED_FIELDS, "AskUserQuestion"));

/** @hime5 plamo-ja.hooks.lib.tool-input.test.matcher */
const Matcher = Schema.Struct({ matcher: Schema.String });
/** @hime5 plamo-ja.hooks.lib.tool-input.test.hooks */
const Hooks = Schema.Struct({ PreToolUse: Schema.NonEmptyArray(Matcher) });
/** @hime5 plamo-ja.hooks.lib.tool-input.test.hooks-file */
const HooksFile = Schema.fromJsonString(Schema.Struct({ hooks: Hooks }));

const questionsInput = (): unknown => ({
  questions: [
    {
      question: "Which one?",
      header: "Pick",
      options: [
        { label: "a", description: "first" },
        { label: "b", description: "second" },
      ],
    },
  ],
});

/** @hime5 plamo-ja.hooks.lib.tool-input.test.translated */
const TRANSLATED = {
  changed: true,
  value: {
    questions: [
      {
        question: "WHICH ONE?",
        header: "Pick",
        options: [
          { label: "A", description: "FIRST" },
          { label: "B", description: "SECOND" },
        ],
      },
    ],
  },
};

const decodeHooks = Schema.decodeUnknownEffect(HooksFile);

describe("translateToolInput", () => {
  it.effect("決まった場所の文字列だけを訳し、元の入力は書き換えない", () =>
    Effect.gen(function* translates() {
      const input = questionsInput();
      const result = yield* translateToolInput(input, QUESTIONS, upper);

      expect(result).toStrictEqual(TRANSLATED);
      expect(input).toStrictEqual(questionsInput());
    }),
  );

  it.effect("訳が変わらなければ changed は false", () =>
    Effect.gen(function* unchanged() {
      const result = yield* translateToolInput({ text: "済み" }, ["text"], Effect.succeed);

      expect(result.changed).toBe(false);
    }),
  );
});

layer(nodeServices)("hooks.json", (test) => {
  test.effect("matcher は訳すツールと同じ並び", () =>
    Effect.gen(function* matcher() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const text = yield* fs.readFileString(path.join(import.meta.dirname, "../hooks.json"));
      const hooks = yield* decodeHooks(text);
      const pattern = new RegExp(Arr.headNonEmpty(hooks.hooks.PreToolUse).matcher, "u");
      for (const tool of Rec.keys(TRANSLATED_FIELDS)) {
        expect(pattern.test(tool)).toBe(true);
      }

      expect(pattern.test("mcp__hearthbot__request_decision")).toBe(false);
      expect(pattern.test("Bash")).toBe(false);
    }),
  );
});

describe("fieldTexts", () => {
  it("訳す場所の文字列を順に返す", () => {
    expect(fieldTexts({ text: "Hi.", attached_outputs: [] }, ["text"])).toStrictEqual(["Hi."]);
    expect(fieldTexts({}, ["text"])).toStrictEqual([]);
  });
});
