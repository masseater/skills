import { expect, test } from "claude-code/testing";

import { compose, splitUnits } from "./select-lines.ts";
import { Array as Arr, Option, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.select-lines.test.fenced */
const FENCED = 2;
/** @hime5 cogload.hooks.select-lines.test.one-detail */
const ONE_DETAIL = 1;

test("a fenced block, a table and a heading are units the model does not judge", () => {
  const units = splitUnits(
    Arr.join(
      [
        "# 見出し",
        "直します。",
        "```ts",
        "const a = 1",
        "",
        "const b = 2",
        "```",
        "| a | b |",
        "| - | - |",
        "",
        "直しました。",
      ],
      "\n",
    ),
  );

  expect(
    pipe(
      units,
      Arr.map((unit) => unit.isJudged),
    ),
  ).toEqual([false, true, false, false, true]);
  expect(
    pipe(
      Arr.get(units, FENCED),
      Option.map((unit) => unit.text),
    ),
  ).toEqual(Option.some("```ts\nconst a = 1\n\nconst b = 2\n```"));
});

test("questions move to the end and details are dropped", () => {
  const units = splitUnits(
    Arr.join(["直します。", "よいですか。", "読みました。", "直しました。"], "\n"),
  );
  const composed = compose(units, ["start", "ask", "detail", "done"]);

  expect(composed.shown).toBe("直します。\n直しました。\n\nよいですか。");
  expect(composed.ask).toEqual(["よいですか。"]);
  expect(composed.dropped).toBe(ONE_DETAIL);
});
