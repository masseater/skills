import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { decide, denial, touchesPrinciple } from "./principle-guard.ts";

const PRINCIPLE = "/home/user/skills/plugins/mstyle-principles/skills/principle-measure/SKILL.md";

describe("touchesPrinciple", () => {
  it("catches file tools on a principle", () => {
    expect(touchesPrinciple({ toolName: "Edit", toolInput: { file_path: PRINCIPLE } })).toBe(true);
    expect(
      touchesPrinciple({
        toolName: "Write",
        toolInput: { file_path: "plugins/x/skills/principle-new/SKILL.md" },
      }),
    ).toBe(true);
  });

  it("leaves the code and README of the principles plugin alone", () => {
    const hook = "/home/user/skills/plugins/mstyle-principles/hooks/lib/principle-guard.ts";

    expect(touchesPrinciple({ toolName: "Write", toolInput: { file_path: hook } })).toBe(false);
    expect(
      touchesPrinciple({
        toolName: "Edit",
        toolInput: { file_path: "plugins/mstyle-principles/README.md" },
      }),
    ).toBe(false);
  });

  it("catches removing the whole principles plugin", () => {
    expect(
      touchesPrinciple({
        toolName: "Bash",
        toolInput: { command: `rm -r plugins/mstyle-principles` },
      }),
    ).toBe(true);
    expect(
      touchesPrinciple({
        toolName: "Bash",
        toolInput: { command: `rm -rf plugins/mstyle-principles/skills/` },
      }),
    ).toBe(true);
  });
});

describe("touchesPrinciple outside the principles", () => {
  it("leaves the principles of a library to its repository", () => {
    expect(
      touchesPrinciple({ toolName: "Edit", toolInput: { file_path: "libs/msch/PRINCIPLE.md" } }),
    ).toBe(false);
  });

  it("leaves other skills alone", () => {
    expect(
      touchesPrinciple({
        toolName: "Edit",
        toolInput: { file_path: "/r/plugins/mstyle/skills/writing/SKILL.md" },
      }),
    ).toBe(false);
    expect(
      touchesPrinciple({
        toolName: "Edit",
        toolInput: { file_path: "/r/plugins/mstyle/skills/principles-old/SKILL.md" },
      }),
    ).toBe(false);
  });
});

describe("touchesPrinciple on shell commands", () => {
  it("catches shell writes but not reads", () => {
    expect(
      touchesPrinciple({
        toolName: "Bash",
        toolInput: { command: `sed -i 's/a/b/' ${PRINCIPLE}` },
      }),
    ).toBe(true);
    expect(
      touchesPrinciple({ toolName: "Bash", toolInput: { command: `echo x > ${PRINCIPLE}` } }),
    ).toBe(true);
    expect(
      touchesPrinciple({ toolName: "Bash", toolInput: { command: `git rm -r ${PRINCIPLE}` } }),
    ).toBe(true);
    expect(touchesPrinciple({ toolName: "Bash", toolInput: { command: `cat ${PRINCIPLE}` } })).toBe(
      false,
    );
    expect(
      touchesPrinciple({ toolName: "Bash", toolInput: { command: `sed -n 1,5p ${PRINCIPLE}` } }),
    ).toBe(false);
  });

  it("catches a commit that claims the owner's words", () => {
    expect(
      touchesPrinciple({
        toolName: "Bash",
        toolInput: { command: 'git commit -m "x\n\nOwner-Said: 直して"' },
      }),
    ).toBe(true);
    expect(
      touchesPrinciple({ toolName: "Bash", toolInput: { command: 'git commit -m "docs: x"' } }),
    ).toBe(false);
  });
});

describe("decide", () => {
  const edit = { toolName: "Edit", toolInput: { file_path: PRINCIPLE } };

  it("denies outside a principle session", () => {
    expect(decide(edit, false)).toStrictEqual(Option.some(denial));
  });

  it("allows inside a principle session", () => {
    expect(decide(edit, true)).toStrictEqual(Option.none());
  });
});
