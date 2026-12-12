import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { looksBroken, renderLines, splitLines, translatableUnits } from "./render.ts";
import type { Rendered } from "./render.ts";

const fake = (sources: readonly string[]): Effect.Effect<readonly string[]> =>
  Effect.succeed(
    pipe(
      sources,
      Arr.map((en) => `JA(${en})`),
    ),
  );

const rendered = (text: string, fence: Option.Option<string>): Effect.Effect<Rendered> =>
  renderLines(splitLines(text), fence, fake);

const shown = (text: string): Effect.Effect<string> =>
  rendered(text, Option.none()).pipe(Effect.map((done) => done.text));

/** @hime5 plamo-ja.hooks.lib.render.test.case */
interface Case {
  readonly name: string;
  readonly text: string;
  readonly expected: string;
}

/** @hime5 plamo-ja.hooks.lib.render.test.table */
const TABLE = "```ts\nconst a = 1;\n```\n| a | b |\n";

const CASES: readonly Case[] = [
  {
    name: "段落の続く行を 1 つにまとめて訳し、空行はそのまま残す",
    text: "First line\ncontinues here.\n\nNext.\n",
    expected: "JA(First line continues here.)\n\nJA(Next.)\n",
  },
  {
    name: "見出しと箇条書きは記号を残して本文だけを訳す",
    text: "## Result\n- It works.\n1. Run it.\n",
    expected: "## JA(Result)\n- JA(It works.)\n1. JA(Run it.)\n",
  },
  {
    name: "見出しの次の行は見出しに含めず、別に訳す",
    text: "## The idea\nClaude writes in English.\nPLaMo translates it.\n",
    expected: "## JA(The idea)\nJA(Claude writes in English. PLaMo translates it.)\n",
  },
  {
    name: "太字だけの行は次の行とまとめず、1 行で訳す",
    text: "**Cause**\nThe refresh ran twice.\n**Fix:**\n- Run it once.\n",
    expected: "JA(**Cause**)\nJA(The refresh ran twice.)\nJA(**Fix:**)\n- JA(Run it once.)\n",
  },
  { name: "コードフェンスと表は訳さない", text: TABLE, expected: TABLE },
  { name: "末尾に改行の無い行も改行を足さずに出す", text: "Partial", expected: "JA(Partial)" },
  {
    name: "英文は訳し、コードだけの行と日本語の行は訳さない",
    text: "The test passed.\n\n`vp run check`\n\nテストは `vp check` で通った\n",
    expected: "JA(The test passed.)\n\n`vp run check`\n\nテストは `vp check` で通った\n",
  },
  {
    name: "✓ ✱ ○ で始まる行は 1 行ずつ訳し、印を残す",
    text: "✓ Done.\n✱ Doing.\n○ Later.\n",
    expected: "✓ JA(Done.)\n✱ JA(Doing.)\n○ JA(Later.)\n",
  },
];

describe("renderLines", () => {
  it.effect.each(CASES)("$name", (one) =>
    Effect.gen(function* each() {
      const text = yield* shown(one.text);

      expect(text).toBe(one.expected);
    }),
  );

  it.effect("フェンスが開いたままの状態をバッチをまたいで持ち越す", () =>
    Effect.gen(function* carried() {
      const opened = yield* rendered("```\n", Option.none());
      const closed = yield* rendered("echo hi\n```\nDone.\n", opened.fence);

      expect(opened.fence).toStrictEqual(Option.some("```"));
      expect(closed).toStrictEqual({ text: "echo hi\n```\nJA(Done.)\n", fence: Option.none() });
    }),
  );
});

describe("translatableUnits", () => {
  it("訳す本文だけを返し、リンク先の URL は英字に数えない", () => {
    const link = "[#1087](https://github.com/masseater/masseater.dev/pull/1087)";

    expect(translatableUnits("Merged.\n\nテストは通った\n")).toStrictEqual(["Merged."]);
    expect(looksBroken(link, link)).toBe(false);
  });

  it("括弧や日本語に接した URL も英字に数えない", () => {
    expect(translatableUnits("詳細は (https://example.com/abc) を見る\n")).toStrictEqual([]);
    expect(translatableUnits("詳細はhttps://example.com/abcを見る\n")).toStrictEqual([]);
    expect(translatableUnits("詳細は www.example.com/abc を見る\n")).toStrictEqual([]);
  });

  it("URL に見えるだけの語は英字に数える", () => {
    expect(translatableUnits("Fix: the build.\n")).toStrictEqual(["Fix: the build."]);
  });
});

describe("looksBroken", () => {
  it("長い英文の訳に日本語が無ければ壊れているとみなす", () => {
    const en = "This sentence is long enough to need a Japanese translation here.";

    expect(looksBroken(en, en)).toBe(true);
    expect(looksBroken(en, "この文は日本語に訳す必要があるほど長い。")).toBe(false);
  });
});
