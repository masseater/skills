import { describe, expect, it } from "vite-plus/test";

import { touchesPrinciple } from "./principle-guard.ts";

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

describe("touchesPrinciple on a PRINCIPLE.md", () => {
  const LIBRARY = "/r/libs/msch/PRINCIPLE.md";

  it("catches file tools on the principle of a directory", () => {
    expect(touchesPrinciple({ toolName: "Edit", toolInput: { file_path: LIBRARY } })).toBe(true);
    expect(
      touchesPrinciple({
        toolName: "MultiEdit",
        toolInput: { file_path: "libs/h56m/PRINCIPLE.md" },
      }),
    ).toBe(true);
    expect(touchesPrinciple({ toolName: "Edit", toolInput: { file_path: `${LIBRARY}.bak` } })).toBe(
      false,
    );
  });

  it("catches shell writes but not reads", () => {
    expect(
      touchesPrinciple({ toolName: "Bash", toolInput: { command: `git rm ${LIBRARY}` } }),
    ).toBe(true);
    expect(touchesPrinciple({ toolName: "Bash", toolInput: { command: `cat ${LIBRARY}` } })).toBe(
      false,
    );
  });
});

describe("touchesPrinciple on GitHub writes", () => {
  it("catches a file written or deleted through the GitHub MCP server", () => {
    expect(
      touchesPrinciple({
        toolName: "mcp__github__create_or_update_file",
        toolInput: { path: "plugins/mstyle-principles/skills/principle-measure/SKILL.md" },
      }),
    ).toBe(true);
    expect(
      touchesPrinciple({
        toolName: "mcp__github__push_files",
        toolInput: { files: [{ path: "README.md" }, { path: "libs/msch/PRINCIPLE.md" }] },
      }),
    ).toBe(true);
    expect(
      touchesPrinciple({
        toolName: "mcp__github__delete_file",
        toolInput: { path: "plugins/mstyle/skills/writing/SKILL.md" },
      }),
    ).toBe(false);
  });
});

describe("touchesPrinciple outside the principles", () => {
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
