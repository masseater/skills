import { Array as Arr, Option, Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { ownerCommand, ownerSwitch, switchedOnIn } from "./owner-switch.ts";

/** @hime5 mstyle-principles.hooks.lib.owner-switch.test.commands */
const COMMANDS = ["/do-principle", "/mstyle-principles:do-principle"];
/** @hime5 mstyle-principles.hooks.lib.owner-switch.test.enable */
const ENABLE = "/do-principle enable";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.test.disable */
const DISABLE = "/do-principle disable";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.test.quoted */
const QUOTED = `<message from="human" trust="principal">${ENABLE}</message>`;
/** @hime5 mstyle-principles.hooks.lib.owner-switch.test.slash-enable */
const SLASH_ENABLE =
  "<command-message>mstyle-principles:do-principle</command-message>\n<command-name>/mstyle-principles:do-principle</command-name>\n<command-args>enable</command-args>";
/** @hime5 mstyle-principles.hooks.lib.owner-switch.test.slash-bare */
const SLASH_BARE = "<command-name>/mstyle-principles:do-principle</command-name>";

const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

const encodeLine = (entry: object): string => Option.getOrElse(encodeJson(entry), () => "");

const prompt = (content: unknown, extra: object = {}): string =>
  encodeLine({ type: "user", message: { role: "user", content }, ...extra });

const transcript = (lines: readonly string[]): string => `${Arr.join(lines, "\n")}\n`;

const switchedOn = (lines: readonly string[]): boolean => switchedOnIn(transcript(lines), COMMANDS);

const commandOf = (text: string): Option.Option<string> => ownerCommand(text, COMMANDS);

const switchOf = (text: string): Option.Option<boolean> => ownerSwitch(text, COMMANDS);

describe("ownerCommand", () => {
  it("gives the arguments of a command typed as the prompt", () => {
    expect(commandOf(ENABLE)).toStrictEqual(Option.some("enable"));
    expect(commandOf("  /mstyle-principles:do-principle disable ")).toStrictEqual(
      Option.some("disable"),
    );
    expect(commandOf("/do-principle")).toStrictEqual(Option.some(""));
  });

  it("does not take a longer command that starts with the same text", () => {
    expect(commandOf("/do-principles enable")).toStrictEqual(Option.none());
  });

  it("counts a message the owner wrote in a project thread", () => {
    const wake = `<wake><message from="human" trust="principal" author="x">${DISABLE}</message></wake>`;

    expect(commandOf(wake)).toStrictEqual(Option.some("disable"));
    expect(commandOf(`<cited author="user">${ENABLE}</cited>`)).toStrictEqual(
      Option.some("enable"),
    );
  });

  it("does not count a message from another agent or a mention in passing", () => {
    expect(commandOf(`<message from="agent" trust="relay">${ENABLE}</message>`)).toStrictEqual(
      Option.none(),
    );
    expect(commandOf(`please run ${ENABLE}`)).toStrictEqual(Option.none());
  });
});

describe("ownerSwitch", () => {
  it("turns on with enable or any other argument and off with disable", () => {
    expect(switchOf(ENABLE)).toStrictEqual(Option.some(true));
    expect(switchOf("/do-principle 計測の原則")).toStrictEqual(Option.some(true));
    expect(switchOf(DISABLE)).toStrictEqual(Option.some(false));
    expect(switchOf("原則を直して")).toStrictEqual(Option.none());
  });
});

describe("switchedOnIn", () => {
  it("is off in a transcript without the entry command", () => {
    expect(switchedOn([prompt("原則を直して")])).toBe(false);
    expect(switchedOnIn("", COMMANDS)).toBe(false);
  });

  it("turns on with the slash command as Claude Code records it", () => {
    expect(switchedOn([prompt(SLASH_ENABLE)])).toBe(true);
    expect(switchedOn([prompt(SLASH_BARE)])).toBe(true);
  });

  it("follows the last switch the owner typed", () => {
    const textBlocks = prompt([{ type: "text", text: ENABLE }]);

    expect(switchedOn([prompt(SLASH_ENABLE), prompt(DISABLE)])).toBe(false);
    expect(switchedOn([prompt(DISABLE), textBlocks])).toBe(true);
  });

  it("does not count tool results, skill bodies, compaction summaries or the assistant", () => {
    const lines = [
      prompt([{ type: "tool_result", tool_use_id: "t", content: QUOTED }]),
      prompt([{ type: "text", text: ENABLE }], { isMeta: true }),
      prompt(QUOTED, { isCompactSummary: true }),
      encodeLine({ type: "assistant", message: { content: ENABLE } }),
    ];

    expect(switchedOn(lines)).toBe(false);
  });
});
