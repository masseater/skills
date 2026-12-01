import { describe, expect, it } from "vite-plus/test";
import { newGroup, PROJECT_TYPES, renderInstructions } from "./render-instructions.ts";

const GROUP = "grp-0123456789ab";

describe("renderInstructions", () => {
  it.each(PROJECT_TYPES)(
    "fills the project name into the %s Instructions and leaves no placeholder",
    (type) => {
      const text = renderInstructions({ project: "個人PJ", type, group: null });
      expect(text).toContain('project = "個人PJ"');
      expect(text).not.toContain("{{");
    },
  );

  it("gives each type its own block", () => {
    const [task, research, activity] = PROJECT_TYPES.map((type) =>
      renderInstructions({ project: "p", type, group: null }),
    );
    expect([task, research, activity].map((text) => text?.includes("タスク実行"))).toEqual([
      true,
      false,
      false,
    ]);
    expect(research).toContain("情報収集");
    expect(activity).toContain("アクティビティ");
  });

  it("tells a Project that is not an engagement to stay away from restricted memos", () => {
    const text = renderInstructions({ project: "p", type: "task", group: null });
    expect(text).toContain("group 引数を渡さない");
    expect(text).not.toContain("grp-");
  });

  it("restricts every call of an NDA engagement with the group", () => {
    const text = renderInstructions({ project: "p", type: "task", group: GROUP });
    expect(text).toContain(`group = "${GROUP}"`);
    expect(text).not.toContain("group 引数を渡さない");
    expect(text).not.toContain("{{");
  });

  it.each(["", "  ", 'a"b', "a\nb"])("refuses the project name %j", (project) => {
    expect(() => renderInstructions({ project, type: "task", group: null })).toThrow(
      "project name",
    );
  });

  it.each(["grp-", "grp-XYZ", "secret-client", "grp-0123456789abc"])(
    "refuses the group %s",
    (group) => {
      expect(() => renderInstructions({ project: "p", type: "task", group })).toThrow(
        "group must look like",
      );
    },
  );
});

describe("newGroup", () => {
  it("makes a neutral codename that is different each time", () => {
    const [first, second] = [newGroup(), newGroup()];
    expect(first).toMatch(/^grp-[0-9a-f]{12}$/);
    expect(first).not.toBe(second);
  });
});
