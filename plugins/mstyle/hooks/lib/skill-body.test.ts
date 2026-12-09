import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { deliveredOf, keyOf, portable, rendered } from "./skill-body.ts";

/** @hime5 mstyle.hooks.lib.skill-body.test.root */
const ROOT = "/home/u/.claude/plugins/synced/account/demo";
/** @hime5 mstyle.hooks.lib.skill-body.test.dir */
const DIR = `${ROOT}/skills/rule`;
/** @hime5 mstyle.hooks.lib.skill-body.test.moved */
const MOVED = "/home/u/.claude/plugins/synced/account/demo~g3/skills/rule";
/** @hime5 mstyle.hooks.lib.skill-body.test.file */
const FILE = `---\nname: rule\n---\n\nRun \${CLAUDE_SKILL_DIR}/a.sh, then \${CLAUDE_PLUGIN_ROOT}/hooks/b.sh.\n`;

describe("rendered", () => {
  it("drops the frontmatter and fills the folders the way Claude Code does", () => {
    expect(rendered(FILE, DIR)).toBe(`Run ${DIR}/a.sh, then ${ROOT}/hooks/b.sh.`);
  });
});

describe("portable", () => {
  it("reads two copies of one file in two plugin folders the same", () => {
    expect(portable(rendered(FILE, DIR), DIR)).toBe(portable(rendered(FILE, MOVED), MOVED));
  });
});

describe("keyOf", () => {
  it("gives every generation of a synced plugin's skill one key and leaves other folders alone", () => {
    expect([keyOf(MOVED), keyOf("/repo/.claude/skills/x~g2/y")]).toStrictEqual([
      DIR,
      "/repo/.claude/skills/x~g2/y",
    ]);
  });
});

describe("deliveredOf", () => {
  it("reads the folder and the body of a delivered skill without the arguments line", () => {
    expect(
      deliveredOf(`Base directory for this skill: ${DIR}\n\n# rule\n\nARGUMENTS: x`),
    ).toStrictEqual(Option.some({ dir: DIR, body: "# rule" }));
    expect(deliveredOf("# rule")).toStrictEqual(Option.none());
  });
});
