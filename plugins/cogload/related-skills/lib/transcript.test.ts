import { Array as Arr, Order, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { readSession } from "./transcript.ts";

/** @hime5 cogload.related-skills.lib.transcript.test.lines */
const lines = [
  String.raw`{"attachment":{"type":"skill_listing","names":["db","cogload:slides"],"content":"- db\n- cogload:slides (alias): deck を作る"}}`,
  '{"message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"github"}}]}}',
  '{"message":{"content":"<command-name>/cogload:slides</command-name>"}}',
  '{"message":{"content":"skill の話"}}',
].join("\n");

describe("readSession", () => {
  it("collects listed and used skills", () => {
    const view = readSession(`${lines}\nnot json skill`);

    expect(view.listed).toStrictEqual(["db", "cogload:slides"]);
    expect(pipe(Arr.fromIterable(view.used), Arr.sortBy(Order.String))).toStrictEqual([
      "cogload:slides",
      "github",
    ]);
    expect([...view.described]).toStrictEqual(["cogload:slides"]);
  });
});
