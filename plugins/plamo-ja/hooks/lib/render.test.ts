import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option } from "effect";

import { looksBroken, renderLines, splitLines, translatableUnits } from "./render.ts";

const fake = (sources: readonly string[]): Effect.Effect<readonly string[]> =>
  Effect.succeed(Arr.map(sources, (en) => `JA(${en})`));

const rendered = (text: string, fence: Option.Option<string> = Option.none()) =>
  renderLines(splitLines(text), fence, fake);

const shown = (text: string): Effect.Effect<string> =>
  Effect.map(rendered(text), (done) => done.text);

describe("renderLines", () => {
  it.effect("段落の続く行を 1 つにまとめて訳し、空行はそのまま残す", () =>
    Effect.gen(function* paragraphs() {
      expect(yield* shown("First line\ncontinues here.\n\nNext.\n")).toBe(
        "JA(First line continues here.)\n\nJA(Next.)\n",
      );
    }),
  );

  it.effect("見出しと箇条書きは記号を残して本文だけを訳す", () =>
    Effect.gen(function* markers() {
      expect(yield* shown("## Result\n- It works.\n1. Run it.\n")).toBe(
        "## JA(Result)\n- JA(It works.)\n1. JA(Run it.)\n",
      );
    }),
  );

  it.effect("見出しの次の行は見出しに含めず、別に訳す", () =>
    Effect.gen(function* heading() {
      expect(yield* shown("## The idea\nClaude writes in English.\nPLaMo translates it.\n")).toBe(
        "## JA(The idea)\nJA(Claude writes in English. PLaMo translates it.)\n",
      );
    }),
  );

  it.effect("太字だけの行は次の行とまとめず、1 行で訳す", () =>
    Effect.gen(function* labels() {
      expect(yield* shown("**Cause**\nThe refresh ran twice.\n**Fix:**\n- Run it once.\n")).toBe(
        "JA(**Cause**)\nJA(The refresh ran twice.)\nJA(**Fix:**)\n- JA(Run it once.)\n",
      );
    }),
  );

  it.effect("コードフェンスと表は訳さない", () =>
    Effect.gen(function* verbatim() {
      const text = "```ts\nconst a = 1;\n```\n| a | b |\n";
      expect(yield* shown(text)).toBe(text);
    }),
  );

  it.effect("フェンスが開いたままの状態をバッチをまたいで持ち越す", () =>
    Effect.gen(function* carried() {
      const opened = yield* rendered("```\n");
      expect(opened.fence).toStrictEqual(Option.some("```"));
      const closed = yield* rendered("echo hi\n```\nDone.\n", opened.fence);
      expect(closed).toStrictEqual({ text: "echo hi\n```\nJA(Done.)\n", fence: Option.none() });
    }),
  );

  it.effect("末尾に改行の無い行も改行を足さずに出す", () =>
    Effect.gen(function* partial() {
      expect(yield* shown("Partial")).toBe("JA(Partial)");
    }),
  );
});

describe("訳すかどうかの判定", () => {
  it.effect("英文は訳し、コードだけの行と日本語の行は訳さない", () =>
    Effect.gen(function* mixed() {
      expect(
        yield* shown("The test passed.\n\n`vp run check`\n\nテストは `vp check` で通った\n"),
      ).toBe("JA(The test passed.)\n\n`vp run check`\n\nテストは `vp check` で通った\n");
    }),
  );
});

describe("進捗の印", () => {
  it.effect("✓ ✱ ○ で始まる行は 1 行ずつ訳し、印を残す", () =>
    Effect.gen(function* progress() {
      expect(yield* shown("✓ Done.\n✱ Doing.\n○ Later.\n")).toBe(
        "✓ JA(Done.)\n✱ JA(Doing.)\n○ JA(Later.)\n",
      );
    }),
  );
});

describe("translatableUnits", () => {
  it("訳す本文だけを返し、リンク先の URL は英字に数えない", () => {
    const link = "[#1087](https://github.com/masseater/masseater.dev/pull/1087)";
    expect(translatableUnits("Merged.\n\nテストは通った\n")).toStrictEqual(["Merged."]);
    expect(looksBroken(link, link)).toBe(false);
  });
});

describe("looksBroken", () => {
  it("長い英文の訳に日本語が無ければ壊れているとみなす", () => {
    const en = "This sentence is long enough to need a Japanese translation here.";
    expect(looksBroken(en, en)).toBe(true);
    expect(looksBroken(en, "この文は日本語に訳す必要があるほど長い。")).toBe(false);
  });
});
